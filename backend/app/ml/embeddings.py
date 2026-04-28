import google.generativeai as genai
from functools import lru_cache
from app.core.config import settings
from app.services.supabase_service import supabase_service

# We will configure the API key dynamically inside the functions
# to avoid global state overriding by other services.

EMBEDDING_MODEL = "models/gemini-embedding-001"

def generate_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Generates embeddings for a batch of strings efficiently."""
    if not texts:
        return []
    
    genai.configure(api_key=settings.GEMINI_API_KEY_TRANSCRIPTION)
    
    # Using retrieval_document task type for content going into the database
    response = genai.embed_content(
        model=EMBEDDING_MODEL,
        content=texts,
        task_type="retrieval_document",
        output_dimensionality=768
    )
    return response['embedding']

@lru_cache(maxsize=128)
def generate_embedding(text: str) -> list[float]:
    """Generates an embedding for a single query, cached for efficiency."""
    genai.configure(api_key=settings.GEMINI_API_KEY_TRANSCRIPTION)
    
    # Using retrieval_query task type for user search strings
    response = genai.embed_content(
        model=EMBEDDING_MODEL,
        content=text,
        task_type="retrieval_query",
        output_dimensionality=768
    )
    return response['embedding']

def search_similar(query: str, threshold: float = 0.5, limit: int = 10) -> list[dict]:
    """
    1. Embeds the user query.
    2. Calls the Supabase RPC function to perform HNSW cosine distance search.
    """
    query_vector = generate_embedding(query)
    
    # Call the match_transcript_chunks RPC
    res = supabase_service.client.rpc(
        "match_transcript_chunks",
        {
            "query_embedding": query_vector,
            "match_threshold": threshold,
            "match_count": limit
        }
    ).execute()
    
    return res.data or []
