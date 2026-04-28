-- Migration: 010_persistent_chat.sql
-- Adds a chat_history column to the meetings table for persistent AI interactions.

ALTER TABLE meetings
ADD COLUMN IF NOT EXISTS chat_history JSONB DEFAULT '[]'::jsonb;
