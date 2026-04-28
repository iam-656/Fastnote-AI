import difflib
import json

def compute_edit_distance(text1: str, text2: str) -> float:
    """
    Computes a normalized edit distance between two strings using difflib.
    Returns a float between 0.0 and 1.0, where:
    0.0 = identical
    1.0 = completely different
    """
    if not text1 and not text2:
        return 0.0
    
    # SequenceMatcher.ratio() returns a float in [0, 1] measuring the similarity.
    # We subtract it from 1.0 to get a "distance" metric.
    similarity = difflib.SequenceMatcher(None, text1, text2).ratio()
    return round(1.0 - similarity, 4)

def compute_action_item_accuracy(ai_items: list[dict], user_items: list[dict]) -> float:
    """
    Computes a complex accuracy metric between AI-generated action items and user-edited action items.
    It compares the text, owner, and structure by finding the best SequenceMatcher ratio for each item,
    penalized by the length difference between the lists.
    Returns a float between 0.0 and 1.0 (1.0 = perfect match).
    """
    if not ai_items and not user_items:
        return 1.0
    if not ai_items or not user_items:
        return 0.0

    ai_strings = [json.dumps(item, sort_keys=True).lower() for item in ai_items]
    user_strings = [json.dumps(item, sort_keys=True).lower() for item in user_items]
    
    total_similarity = 0.0
    for u_str in user_strings:
        best_match = 0.0
        for a_str in ai_strings:
            sim = difflib.SequenceMatcher(None, u_str, a_str).ratio()
            if sim > best_match:
                best_match = sim
        total_similarity += best_match

    # Base accuracy is average similarity of user items
    base_accuracy = total_similarity / len(user_items)
    
    # Penalize if AI generated too many or too few items compared to user
    count_penalty = min(len(ai_items), len(user_items)) / max(len(ai_items), len(user_items))
    
    return round(base_accuracy * count_penalty, 4)
