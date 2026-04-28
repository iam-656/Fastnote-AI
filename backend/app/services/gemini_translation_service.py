import json
import google.generativeai as genai
from app.core.config import settings
from app.services.supabase_service import supabase_service

class GeminiTranslationService:
    def __init__(self):
        pass

    async def translate_meeting(self, meeting_id: str, target_language: str) -> dict:
        """
        Translates an existing transcript and summary into the target_language
        and overwrites the database records.
        """
        genai.configure(api_key=settings.GEMINI_API_KEY_SUMMARY)
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        meeting = supabase_service.get_meeting(meeting_id)
        if not meeting:
            raise ValueError(f"Meeting {meeting_id} not found.")

        # 1. Fetch current transcript and summary
        chunks = supabase_service.get_transcript_chunks(meeting_id)
        summary = supabase_service.get_summary(meeting_id)

        if not chunks:
            raise ValueError("No transcript found to translate. Run analysis first.")

        # 2. Format current context
        transcript_text = "\n".join([
            f"{c['speaker']} [{c['start_time']:.2f}s - {c['end_time']:.2f}s]: {c['text']}"
            for c in chunks
        ])
        
        summary_text = ""
        if summary:
            summary_text = f"TLDR: {summary.get('tldr', '')}\nBullet Summary: {summary.get('bullet_summary', [])}\nAction Items: {summary.get('action_items', [])}\nKey Decisions: {summary.get('key_decisions', [])}"

        # 3. Request translation
        prompt = (
            f"You are an expert translator. Translate the following meeting transcript and summary exactly into {target_language}.\n"
            "Keep all timestamps and speaker labels exactly the same. Do not summarize further, just translate.\n\n"
            "You must return ONLY valid JSON matching exactly this structure (no markdown fences):\n"
            "{\n"
            '  "summary": {"tldr": "string", "bullet_summary": ["string"], "key_decisions": ["string"]},\n'
            '  "actionItems": [{"text": "string", "owner": "string", "dueDate": "string"}],\n'
            '  "transcript": [{"speaker": "string", "text": "string", "start_time": 0.0, "end_time": 0.0}]\n'
            "}\n\n"
            f"--- EXISTING SUMMARY ---\n{summary_text}\n\n"
            f"--- EXISTING TRANSCRIPT ---\n{transcript_text}"
        )

        config = genai.GenerationConfig(
            response_mime_type="application/json"
        )

        print(f"[Translation] Translating meeting {meeting_id} to {target_language}...")
        response = model.generate_content(prompt, generation_config=config)

        content = response.text.strip()
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        data = json.loads(content)

        # 4. Overwrite DB chunks
        print(f"[Translation] Saving translated chunks and summary...")
        
        # Delete old chunks and summary
        supabase_service.client.table("transcript_chunks").delete().eq("meeting_id", meeting_id).execute()
        supabase_service.client.table("summaries").delete().eq("meeting_id", meeting_id).execute()

        # Save new chunks
        for chunk in data.get("transcript", []):
            supabase_service.add_transcript_chunk(
                meeting_id=meeting_id,
                speaker=chunk.get("speaker", "Unknown"),
                text=chunk.get("text", ""),
                start_time=float(chunk.get("start_time", 0.0)),
                end_time=float(chunk.get("end_time", 0.0))
            )
        
        # Save new summary
        supabase_service.save_summary(meeting_id, {
            "tldr": data.get("summary", {}).get("tldr", ""),
            "bullet_summary": data.get("summary", {}).get("bullet_summary", []),
            "key_decisions": data.get("summary", {}).get("key_decisions", []),
            "action_items": data.get("actionItems", []),
        })

        return {"id": meeting_id, "status": "translated", "language": target_language}

gemini_translation_service = GeminiTranslationService()
