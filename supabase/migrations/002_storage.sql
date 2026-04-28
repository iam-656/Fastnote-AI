-- Create a storage bucket called "meeting-recordings"
INSERT INTO storage.buckets (id, name, public) VALUES ('meeting-recordings', 'meeting-recordings', false);

-- RLS policies for storage objects
-- Allow users to upload their own recordings
CREATE POLICY "Users can upload their own recordings" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'meeting-recordings' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to read their own recordings
CREATE POLICY "Users can read their own recordings" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'meeting-recordings' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to delete their own recordings
CREATE POLICY "Users can delete their own recordings" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'meeting-recordings' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
