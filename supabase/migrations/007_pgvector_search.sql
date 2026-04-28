-- Migration: 007_pgvector_search.sql
-- Enables pgvector and sets up semantic search

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Add embedding column to transcript_chunks
-- Gemini's text-embedding-004 model outputs 768 dimensions
ALTER TABLE transcript_chunks
ADD COLUMN IF NOT EXISTS embedding vector(768);

-- 3. Create HNSW index for fast approximate nearest neighbor search
-- Uses cosine distance (vector_cosine_ops)
CREATE INDEX IF NOT EXISTS idx_transcript_chunks_embedding 
ON transcript_chunks 
USING hnsw (embedding vector_cosine_ops);

-- 4. Create RPC function for similarity search
CREATE OR REPLACE FUNCTION match_transcript_chunks(
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  meeting_id uuid,
  speaker text,
  text text,
  start_time float,
  end_time float,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    tc.id,
    tc.meeting_id,
    tc.speaker,
    tc.text,
    tc.start_time,
    tc.end_time,
    1 - (tc.embedding <=> query_embedding) AS similarity
  FROM transcript_chunks tc
  -- Ensure we only search chunks that actually have embeddings
  WHERE tc.embedding IS NOT NULL 
    AND 1 - (tc.embedding <=> query_embedding) > match_threshold
  ORDER BY tc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
