import psycopg2

try:
    conn = psycopg2.connect(
        host='db.pkimxjsezisymekpcvuu.supabase.co',
        port=5432,
        user='postgres',
        password='4210127025663F@st3029',
        dbname='postgres'
    )
    cur = conn.cursor()
    cur.execute("SELECT policyname, tablename FROM pg_policies WHERE tablename IN ('transcript_chunks', 'summaries');")
    for row in cur.fetchall():
        print(row)
except Exception as e:
    print(f"Error: {e}")
