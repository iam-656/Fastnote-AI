# Fastnote AI - AI Meeting Notetaker

An AI-powered meeting notetaker that captures audio from Google Meet, transcribes it in real-time, and generates summaries using LLMs.

## Project Structure

- `extension/`: Chrome Extension (Manifest V3) for capturing audio/video and displaying live transcripts.
- `backend/`: Python (FastAPI) backend for audio processing, transcription, and AI summarization.
- `frontend/`: Next.js 14 dashboard for viewing meeting history and AI insights.
- `shared/`: Shared TypeScript types and utilities.

## Tech Stack

- **Backend**: Python, FastAPI, WebSockets, AssemblyAI, OpenAI/Gemini.
- **Frontend**: Next.js 14, Tailwind CSS, Supabase.
- **Extension**: Manifest V3, TypeScript, Webpack.
- **Database**: Supabase (PostgreSQL).

## Setup Instructions

1. **Prerequisites**:
   - Node.js 20+
   - Python 3.10+
   - Supabase Account
   - Gemini API Key

2. **Backend Setup**:
   - `cd backend`
   - Create a virtual environment: `python -m venv venv`
   - Activate: `venv\Scripts\activate` (Windows)
   - `pip install -r requirements.txt`
   - `uvicorn main:app --reload`

3. **Frontend Setup**:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

4. **Extension Setup**:
   - `cd extension`
   - `npm install`
   - `npm run build`
   - Load `extension/dist` into Chrome as an unpacked extension.
