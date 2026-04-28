-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create meetings table
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status TEXT DEFAULT 'recording' CHECK (status IN ('recording', 'processing', 'done')),
  duration_seconds INT DEFAULT 0,
  video_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create transcript_chunks table
CREATE TABLE transcript_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE NOT NULL,
  speaker TEXT,
  text TEXT NOT NULL,
  start_time FLOAT NOT NULL,
  end_time FLOAT NOT NULL,
  confidence FLOAT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create summaries table
CREATE TABLE summaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE UNIQUE NOT NULL,
  tldr TEXT,
  bullet_summary JSONB,
  action_items JSONB,
  key_decisions JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Set up Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE summaries ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Policies for meetings
CREATE POLICY "Users can view their own meetings" ON meetings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own meetings" ON meetings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own meetings" ON meetings
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own meetings" ON meetings
  FOR DELETE USING (auth.uid() = user_id);

-- Policies for transcript_chunks
CREATE POLICY "Users can view chunks of their meetings" ON transcript_chunks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = transcript_chunks.meeting_id
      AND meetings.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert chunks into their meetings" ON transcript_chunks
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = transcript_chunks.meeting_id
      AND meetings.user_id = auth.uid()
    )
  );

-- Policies for summaries
CREATE POLICY "Users can view summaries of their meetings" ON summaries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = summaries.meeting_id
      AND meetings.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert summaries for their meetings" ON summaries
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM meetings
      WHERE meetings.id = summaries.meeting_id
      AND meetings.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX idx_meetings_user_id ON meetings(user_id);
CREATE INDEX idx_transcript_chunks_meeting_id ON transcript_chunks(meeting_id);
CREATE INDEX idx_summaries_meeting_id ON summaries(meeting_id);

-- Handle profile creation on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
