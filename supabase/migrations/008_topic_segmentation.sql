-- Migration: 008_topic_segmentation.sql
-- Adds the topics column to store auto-segmented meeting topics

ALTER TABLE summaries
ADD COLUMN IF NOT EXISTS topics JSONB;
