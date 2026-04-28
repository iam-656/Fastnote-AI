import numpy as np
from sklearn.cluster import KMeans
import google.generativeai as genai
from app.core.config import settings

# Initialize Gemini for auto-labeling
genai.configure(api_key=settings.GEMINI_API_KEY_SUMMARY)
model = genai.GenerativeModel('gemini-2.5-flash')

def segment_topics(chunks_data: list[dict]) -> list[dict]:
    """
    Groups transcript chunks into semantic topics using KMeans on embeddings,
    then uses Gemini to auto-label the contiguous segments.
    """
    if not chunks_data or len(chunks_data) < 3:
        return []

    # 1. Extract embeddings and calculate k dynamically
    # embeddings should already be generated and attached to chunks_data
    try:
        X = np.array([c["embedding"] for c in chunks_data])
    except KeyError:
        print("[TopicSegmentation] Error: No embeddings found in chunks_data.")
        return []

    # Dynamically determine K (number of topics)
    # Roughly 1 topic per 5 chunks, bounded between 2 and 5 topics
    k = max(2, min(5, len(chunks_data) // 5))
    
    # Safety check if there are very few chunks
    if len(chunks_data) < k:
        k = len(chunks_data)

    # 2. Run KMeans Clustering
    # This clusters the chunks strictly by semantic meaning
    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X)

    # 3. Group contiguous segments (Temporal Smoothing)
    # Because we want a timeline of topics, we group consecutive chunks 
    # that belong to the same semantic cluster into a single segment.
    segments = []
    current_label = labels[0]
    current_start = chunks_data[0]["start_time"]
    current_text = chunks_data[0]["text"]

    for i in range(1, len(chunks_data)):
        if labels[i] == current_label:
            # Continue current segment
            current_text += " " + chunks_data[i]["text"]
        else:
            # End of segment
            segments.append({
                "start": current_start,
                "end": chunks_data[i-1]["end_time"],
                "text": current_text.strip()
            })
            # Start new segment
            current_label = labels[i]
            current_start = chunks_data[i]["start_time"]
            current_text = chunks_data[i]["text"]

    # Append the last active segment
    segments.append({
        "start": current_start,
        "end": chunks_data[-1]["end_time"],
        "text": current_text.strip()
    })

    # 4. Auto-label using Gemini
    final_segments = []
    print(f"[TopicSegmentation] Auto-labeling {len(segments)} segments...")
    
    for seg in segments:
        # Ignore extremely short micro-segments (< 5 seconds) to reduce noise
        if (seg["end"] - seg["start"]) < 5.0 and len(segments) > 1:
            continue
            
        prompt = (
            "Analyze the following meeting transcript segment and provide a concise 2 to 4 word topic title for it. "
            "Output ONLY the title, no quotes, no markdown, no extra text.\n\n"
            f"Transcript:\n{seg['text']}"
        )
        
        try:
            res = model.generate_content(prompt)
            title = res.text.strip().strip('"').strip("'").title()
        except Exception as e:
            print(f"[TopicSegmentation] Gemini labeling failed for segment: {e}")
            title = "General Discussion"

        final_segments.append({
            "topic": title,
            "start": round(seg["start"], 2),
            "end": round(seg["end"], 2)
        })

    print(f"[TopicSegmentation] Finished mapping {len(final_segments)} final topics.")
    return final_segments
