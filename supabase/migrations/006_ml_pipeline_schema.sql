-- Migration: 006_ml_pipeline_schema.sql
-- Adds necessary columns for the ML data pipeline

-- 1. Add transcript fields to meetings table
ALTER TABLE meetings
ADD COLUMN IF NOT EXISTS transcript_raw TEXT,
ADD COLUMN IF NOT EXISTS transcript_cleaned TEXT;

-- 2. Add feedback and ML tracking fields to summaries table
ALTER TABLE summaries
ADD COLUMN IF NOT EXISTS summary_ai JSONB,
ADD COLUMN IF NOT EXISTS summary_user_edited JSONB,
ADD COLUMN IF NOT EXISTS action_items_ai JSONB,
ADD COLUMN IF NOT EXISTS action_items_user_fixed JSONB,
ADD COLUMN IF NOT EXISTS user_feedback SMALLINT CHECK (user_feedback IN (-1, 0, 1)),
ADD COLUMN IF NOT EXISTS edit_distance FLOAT;

-- Note: created_at already exists on both meetings and summaries tables from 001_initial_schema.sql
