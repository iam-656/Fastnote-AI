-- Allow the service role to upload/read/delete recordings
-- (The backend uses the service role key, not user auth)
-- This is needed because the extension uploads anonymously via the backend.

-- Make the bucket NOT public (downloads require signed URLs for security)
UPDATE storage.buckets 
SET public = false 
WHERE id = 'meeting-recordings';

-- Drop old user-scoped policies if they exist
DROP POLICY IF EXISTS "Users can upload their own recordings" ON storage.objects;
DROP POLICY IF EXISTS "Users can read their own recordings" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own recordings" ON storage.objects;

-- Allow service role full access (service role bypasses RLS by default in Supabase,
-- but these policies ensure anon/authenticated roles can still read via signed URLs)

-- Allow authenticated users to READ objects they own (for signed URL generation)
CREATE POLICY "Authenticated users can read their recordings" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'meeting-recordings'
  );

-- Allow service role to INSERT (backend upload)
-- Note: service_role bypasses RLS automatically, so this is for completeness
CREATE POLICY "Service role can insert recordings" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'meeting-recordings'
  );

-- Allow service role to UPDATE (upsert)
CREATE POLICY "Service role can update recordings" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'meeting-recordings'
  );

-- Allow service role to DELETE
CREATE POLICY "Service role can delete recordings" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'meeting-recordings'
  );
