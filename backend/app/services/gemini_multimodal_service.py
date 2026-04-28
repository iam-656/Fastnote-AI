import json
import time
import os
import httpx
import traceback
import warnings

# Keep current SDK usage while silencing upstream deprecation warning at import time.
with warnings.catch_warnings():
    warnings.filterwarnings(
        "ignore",
        message=r"[\s\S]*google\.generativeai[\s\S]*",
        category=FutureWarning,
    )
    import google.generativeai as genai
from app.core.config import settings
from app.services.supabase_service import supabase_service
from app.services.transcript_cleaner import clean_transcript
from app.ml.action_item_model import action_item_model
from app.ml.embeddings import generate_embeddings_batch


class GeminiMultimodalService:
    def __init__(self):
        self.pro_model = genai.GenerativeModel('gemini-2.5-pro')
        self.flash_model = genai.GenerativeModel('gemini-2.5-flash')

    def _download_video(self, meeting_id: str, video_url: str) -> str:
        """Download video from Supabase to a local temporary file."""
        signed_url = supabase_service.get_signed_url(video_url)
        if not signed_url:
            raise ValueError("Could not generate signed URL for video.")
        
        local_path = f"/tmp/{meeting_id}.webm"
        # Ensure /tmp exists on Windows or Linux
        os.makedirs("/tmp", exist_ok=True)
        
        with httpx.stream("GET", signed_url) as response:
            response.raise_for_status()
            with open(local_path, "wb") as f:
                for chunk in response.iter_bytes(chunk_size=8192):
                    f.write(chunk)
        return local_path

    async def process_meeting(self, meeting_id: str, target_language: str = "English") -> dict:
        """
        End-to-end multimodal pipeline:
        1. Download file locally
        2. Upload to Gemini File API
        3. Poll until ACTIVE
        4. Generate content
        5. Clean up
        6. Save results to DB
        """
        genai.configure(api_key=settings.GEMINI_API_KEY_TRANSCRIPTION)
        
        meeting = supabase_service.get_meeting(meeting_id)
        if not meeting or not meeting.get("video_url"):
            raise ValueError(f"No video found for meeting {meeting_id}.")
        
        # 1. Download file
        print(f"[Gemini] Downloading video for meeting {meeting_id}...")
        local_path = self._download_video(meeting_id, meeting["video_url"])
        print(f"[Gemini] Downloaded to {local_path}")

        gemini_file = None
        try:
            # 2. Upload to Gemini
            print(f"[Gemini] Uploading {local_path} to Gemini File API...")
            gemini_file = genai.upload_file(local_path, mime_type="video/webm")
            print(f"[Gemini] Uploaded as {gemini_file.name}")

            # 3. Poll until ACTIVE
            while gemini_file.state.name == "PROCESSING":
                print(f"[Gemini] Waiting for {gemini_file.name} to process (state={gemini_file.state.name})...")
                time.sleep(5)
                gemini_file = genai.get_file(gemini_file.name)
            
            if gemini_file.state.name == "FAILED":
                raise ValueError("Gemini file processing failed.")
            
            # 4. Generate content
            prompt = (
                "Watch and listen to this meeting. Provide a highly accurate, word-for-word transcript. "
                "You must differentiate speakers based on their vocal tones and accents. "
                "Prefix every paragraph with a timestamp [MM:SS] and a consistent speaker label (e.g., Speaker A, Speaker B). "
                f"Finally, translate all speech and provide the summary, action items, and full transcript exactly and ONLY in this language: {target_language}.\n\n"
                "You must return ONLY valid JSON matching exactly this structure (no markdown fences):\n"
                "{\n"
                '  "summary": {"tldr": "string", "bullet_summary": ["string"], "key_decisions": ["string"]},\n'
                '  "actionItems": [{"text": "string", "owner": "string", "dueDate": "string"}],\n'
                '  "transcript": [{"speaker": "string", "text": "string", "start_time": 0.0, "end_time": 0.0}]\n'
                "}"
            )
            
            config = genai.GenerationConfig(
                response_mime_type="application/json"
            )

            print("[Gemini] Requesting content generation...")
            
            # --- Retry Logic ---
            max_retries = 3
            response = None
            for attempt in range(max_retries):
                try:
                    response = self.pro_model.generate_content([gemini_file, prompt], generation_config=config)
                    break
                except Exception as e:
                    print(f"[Gemini] Attempt {attempt+1} failed: {e}")
                    if attempt == max_retries - 1:
                        # On last attempt, try flash before giving up completely
                        print(f"[Gemini] Falling back to gemini-2.5-flash...")
                        response = self.flash_model.generate_content([gemini_file, prompt], generation_config=config)
                    else:
                        time.sleep(2 ** attempt)
            # -------------------

            print("[Gemini] Content generated successfully.")
            content = response.text
            
            # Clean up markdown fences if Gemini still includes them despite the prompt
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:-3].strip()
            elif content.startswith("```"):
                content = content[3:-3].strip()
                
            data = json.loads(content)

            # 5. Process Transcripts and Clean
            raw_chunks = data.get("transcript", [])
            print(f"[Gemini] Received {len(raw_chunks)} raw chunks. Cleaning...")
            
            cleaned_chunks = clean_transcript(raw_chunks)
            print(f"[Gemini] Cleaned and merged into {len(cleaned_chunks)} chunks.")
            
            # --- Generate Embeddings ---
            print(f"[Gemini] Generating vector embeddings for {len(cleaned_chunks)} chunks...")
            chunk_texts = [c.get("text", "") for c in cleaned_chunks]
            embeddings = generate_embeddings_batch(chunk_texts)
            
            # Prepare bulk insert data
            chunks_data = []
            for idx, chunk in enumerate(cleaned_chunks):
                chunks_data.append({
                    "meeting_id": meeting_id,
                    "speaker": chunk.get("speaker", "Unknown"),
                    "text": chunk.get("text", ""),
                    "start_time": float(chunk.get("start_time", 0.0)),
                    "end_time": float(chunk.get("end_time", 0.0)),
                    "confidence": 1.0,
                    "embedding": embeddings[idx] if idx < len(embeddings) else None
                })
                
            # --- Topic Segmentation ---
            from app.ml.topic_segmentation import segment_topics
            topics_list = segment_topics(chunks_data)
                
            # Save cleaned chunks to DB via bulk insert
            print("[Gemini] Saving chunks and embeddings to database...")
            supabase_service.add_transcript_chunks_batch(chunks_data)
            
            # Save summary
            summary_dict = {
                "tldr": data.get("summary", {}).get("tldr", ""),
                "bullet_summary": data.get("summary", {}).get("bullet_summary", []),
                "key_decisions": data.get("summary", {}).get("key_decisions", []),
            }
            action_items_list = data.get("actionItems", [])
            
            # --- Extract Action Items using ML Model ---
            print("[Gemini] Extracting action items using ML model...")
            for chunk in cleaned_chunks:
                pred = action_item_model.predict(chunk.get("text", ""))
                if pred["is_action_item"]:
                    action_items_list.append({
                        "text": chunk.get("text", ""),
                        "owner": chunk.get("speaker", "Unknown"),
                        "confidence": pred["confidence"]
                    })
            print(f"[Gemini] Total action items extracted: {len(action_items_list)}")
            # -------------------------------------------
            
            supabase_service.save_summary(meeting_id, {
                **summary_dict,
                "action_items": action_items_list,
                "summary_ai": summary_dict,
                "action_items_ai": action_items_list,
                "topics": topics_list,
            })

            # Compile raw and cleaned transcript strings for ML
            raw_transcript = "\n".join([
                f"{c.get('speaker', 'Unknown')} [{c.get('start_time', 0.0):.2f}s]: {c.get('text', '')}"
                for c in raw_chunks
            ])
            cleaned_transcript = "\n".join([
                f"{c.get('speaker', 'Unknown')} [{c.get('start_time', 0.0):.2f}s]: {c.get('text', '')}"
                for c in cleaned_chunks
            ])
            supabase_service.update_meeting_fields(meeting_id, {
                "transcript_raw": raw_transcript.strip(),
                "transcript_cleaned": cleaned_transcript.strip()
            })

            # Update meeting status to done
            supabase_service.update_meeting_status(meeting_id, "done")

            return {"id": meeting_id, "status": "done", "chunks_saved": len(cleaned_chunks)}

        finally:
            # 6. Clean up
            if os.path.exists(local_path):
                os.remove(local_path)
                print(f"[Gemini] Deleted local temp file {local_path}")
            if gemini_file:
                try:
                    genai.delete_file(gemini_file.name)
                    print(f"[Gemini] Deleted remote file {gemini_file.name}")
                except Exception as e:
                    print(f"[Gemini] Error deleting remote file {gemini_file.name}: {e}")

gemini_multimodal_service = GeminiMultimodalService()
