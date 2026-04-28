import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "Fastnote AI"
    SUPABASE_URL: str = os.getenv("SUPABASE_URL")
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    ASSEMBLYAI_API_KEY: str = os.getenv("ASSEMBLYAI_API_KEY")
    GEMINI_API_KEY_SUMMARY: str = os.getenv("GEMINI_API_KEY_SUMMARY")
    GEMINI_API_KEY_TRANSCRIPTION: str = os.getenv("GEMINI_API_KEY_TRANSCRIPTION")
    GEMINI_API_KEY_CHATBOT: str = os.getenv("GEMINI_API_KEY_CHATBOT")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:3000")

settings = Settings()
