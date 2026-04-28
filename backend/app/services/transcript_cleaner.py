import re

def clean_transcript(chunks: list[dict]) -> list[dict]:
    """
    Takes a list of transcript chunks and returns a cleaned version.
    
    1. Removes filler words.
    2. Fixes basic punctuation.
    3. Merges adjacent small chunks from the same speaker.
    """
    if not chunks:
        return []

    # Regex for filler words (case-insensitive, whole words only)
    fillers_pattern = re.compile(r'\b(uh|um|hmm|ah|like|you know)\b[\s,]*', flags=re.IGNORECASE)

    cleaned_chunks = []
    
    for chunk in chunks:
        text = chunk.get("text", "")
        if not text:
            continue
            
        # 1. Remove filler words
        text = fillers_pattern.sub('', text)
        
        # Strip trailing/leading spaces and commas left over
        text = text.strip(' ,')
        
        if not text:
            continue
            
        # 2. Fix punctuation
        # Capitalize first letter
        text = text[0].upper() + text[1:]
        # Ensure it ends with punctuation
        if not text[-1] in ['.', '!', '?']:
            text += '.'

        cleaned_chunk = {
            "speaker": chunk.get("speaker", "Unknown"),
            "text": text,
            "start_time": float(chunk.get("start_time", 0.0)),
            "end_time": float(chunk.get("end_time", 0.0))
        }
        
        # 3. Merge with previous chunk if same speaker and small time gap (< 2.0s)
        if cleaned_chunks:
            prev = cleaned_chunks[-1]
            gap = cleaned_chunk["start_time"] - prev["end_time"]
            
            if prev["speaker"] == cleaned_chunk["speaker"] and gap <= 2.0:
                # Merge
                prev["text"] += " " + cleaned_chunk["text"]
                prev["end_time"] = cleaned_chunk["end_time"]
                continue
                
        cleaned_chunks.append(cleaned_chunk)
        
    return cleaned_chunks
