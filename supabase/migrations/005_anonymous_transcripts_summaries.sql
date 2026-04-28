-- Migration: Allow viewing and inserting transcripts/summaries for anonymous meetings

-- Allow reading transcript chunks if the meeting belongs to the user OR is an anonymous meeting
CREATE POLICY "Anyone can view anonymous chunks" ON transcript_chunks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = transcript_chunks.meeting_id
      AND meetings.user_id IS NULL
    )
  );

-- Allow reading summaries if the meeting belongs to the user OR is an anonymous meeting
CREATE POLICY "Anyone can view anonymous summaries" ON summaries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = summaries.meeting_id
      AND meetings.user_id IS NULL
    )
  );
