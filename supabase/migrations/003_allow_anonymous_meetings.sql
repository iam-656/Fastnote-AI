-- Migration: Allow anonymous meeting creation (no user_id required)
-- Run this in Supabase SQL Editor

-- 1. Make user_id nullable so extension can save meetings without auth
ALTER TABLE meetings ALTER COLUMN user_id DROP NOT NULL;

-- 2. Allow the frontend (anon key) to read meetings with null user_id
-- This lets the dashboard show meetings recorded without auth
CREATE POLICY "Anyone can view anonymous meetings" ON meetings
  FOR SELECT
  USING (user_id IS NULL);

-- 3. Allow the backend service_role to insert meetings without a user_id
-- (service_role bypasses RLS by default, but this makes intent explicit)
CREATE POLICY "Allow insert without user_id" ON meetings
  FOR INSERT
  WITH CHECK (true);
