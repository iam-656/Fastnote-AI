-- No direct user insertion into auth.users via SQL is recommended for production, 
-- but for local development with Supabase CLI, you might use it.
-- This seed file assumes users already exist or focuses on public tables.

-- Insert a sample profile (assuming a user with ID '00000000-0000-0000-0000-000000000000' exists)
-- INSERT INTO profiles (id, display_name, avatar_url) 
-- VALUES ('00000000-0000-0000-0000-000000000000', 'Test User', 'https://avatar.vercel.sh/test');

-- Insert a sample meeting
-- INSERT INTO meetings (id, user_id, title, status, duration_seconds)
-- VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'Weekly Sync', 'done', 300);

-- Insert sample transcript chunks
-- INSERT INTO transcript_chunks (meeting_id, speaker, text, start_time, end_time, confidence)
-- VALUES 
-- ('11111111-1111-1111-1111-111111111111', 'Speaker 1', 'Hello everyone, welcome to the weekly sync.', 0.0, 5.0, 0.99),
-- ('11111111-1111-1111-1111-111111111111', 'Speaker 2', 'Hi, thanks for having me.', 6.0, 10.0, 0.98);

-- Insert sample summary
-- INSERT INTO summaries (meeting_id, tldr, bullet_summary, action_items, key_decisions)
-- VALUES (
--   '11111111-1111-1111-1111-111111111111', 
--   'The team discussed project updates and set goals for the next week.',
--   '["Discussed Phase 1 completion", "Planned Phase 2", "Assigned tasks for the backend switch"]'::jsonb,
--   '[{"text": "Switch to FastAPI", "owner": "Backend Team", "dueDate": "2024-05-01"}]'::jsonb,
--   '["Agreed to use Supabase for Auth", "Confirmed AssemblyAI for transcription"]'::jsonb
-- );
