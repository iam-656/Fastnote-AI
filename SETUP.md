# Fastnote AI Setup Guide

Follow these steps to get Fastnote AI running locally.

## Prerequisites
- Node.js 20+
- Python 3.10+
- FFmpeg installed (for audio processing)
- Supabase Project
- AssemblyAI API Key
- Gemini API Key

## 1. Environment Configuration

### Root `.env` (for Backend)
Copy the provided credentials into a `.env` file in the root directory:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ASSEMBLYAI_API_KEY`
- `GEMINI_API_KEY`

### Frontend `.env.local`
Copy the public keys into `frontend/.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

## 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 4. Extension Setup
```bash
cd extension
npm install
npm run build
```
Then:
1. Open Chrome and go to `chrome://extensions`.
2. Enable "Developer mode".
3. Click "Load unpacked" and select the `extension/dist` folder.

## 5. Database Setup
Run the SQL migrations found in `supabase/migrations/` in your Supabase SQL Editor in the following order:
1. `001_initial_schema.sql`
2. `002_storage.sql`

## 6. Usage
1. Open a Google Meet session.
2. Click the Fastnote AI extension icon.
3. Press **Start Recording**.
4. Real-time transcripts will appear in the overlay.
5. Press **Stop Recording** when finished.
6. View the summary and recording in the dashboard at `http://localhost:3000`.
