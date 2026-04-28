import psycopg2

conn = psycopg2.connect(
    host='db.pkimxjsezisymekpcvuu.supabase.co',
    port=5432,
    user='postgres',
    password='4210127025663F@st3029',
    dbname='postgres'
)
cur = conn.cursor()

try:
    # Fix RLS for transcript_chunks
    cur.execute('''
    CREATE POLICY "Anyone can view anonymous chunks" ON transcript_chunks
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM meetings
          WHERE meetings.id = transcript_chunks.meeting_id
          AND meetings.user_id IS NULL
        )
      );
    ''')
    print("Added policy for transcript_chunks")
except psycopg2.errors.DuplicateObject:
    print("Policy for transcript_chunks already exists")
    conn.rollback()

try:
    # Fix RLS for summaries
    cur.execute('''
    CREATE POLICY "Anyone can view anonymous summaries" ON summaries
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM meetings
          WHERE meetings.id = summaries.meeting_id
          AND meetings.user_id IS NULL
        )
      );
    ''')
    print("Added policy for summaries")
except psycopg2.errors.DuplicateObject:
    print("Policy for summaries already exists")
    conn.rollback()

conn.commit()
cur.close()
conn.close()
print('Successfully fixed RLS policies!')
