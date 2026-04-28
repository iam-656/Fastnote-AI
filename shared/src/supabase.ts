import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const getMeetings = async (userId: string) => {
  const { data, error } = await supabase
    .from('meetings')
    .select('*')
    .eq('user_id', userId)
    .order('started_at', { ascending: false });
  
  if (error) throw error;
  return data;
};

export const getMeeting = async (meetingId: string) => {
  const { data, error } = await supabase
    .from('meetings')
    .select('*, transcript_chunks(*), summaries(*)')
    .eq('id', meetingId)
    .single();
  
  if (error) throw error;
  return data;
};

export const getTranscript = async (meetingId: string) => {
  const { data, error } = await supabase
    .from('transcript_chunks')
    .select('*')
    .eq('meeting_id', meetingId)
    .order('start_time', { ascending: true });
  
  if (error) throw error;
  return data;
};

export const getSummary = async (meetingId: string) => {
  const { data, error } = await supabase
    .from('summaries')
    .select('*')
    .eq('meeting_id', meetingId)
    .single();
  
  if (error) throw error;
  return data;
};
