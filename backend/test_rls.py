import requests
import json
from app.core.config import settings

# Test if we can fetch summaries using the ANON key
url = f"{settings.SUPABASE_URL}/rest/v1/summaries?select=*"
headers = {
    "apikey": settings.SUPABASE_URL, # wait, I don't have the ANON key in .env!
}
