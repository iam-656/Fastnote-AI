import google.generativeai as genai
from app.core.config import settings
from app.services.supabase_service import supabase_service

class GeminiChatbotService:
    def __init__(self):
        # Using flash for faster chat responses
        pass

    async def chat(self, meeting_id: str, messages: list[dict]) -> str:
        """
        Takes a list of message history from the frontend.
        Appends the meeting transcript and summary as System Context.
        Generates the next response.
        """
        genai.configure(api_key=settings.GEMINI_API_KEY_CHATBOT)
        
        meeting = supabase_service.get_meeting(meeting_id)
        if not meeting:
            raise ValueError(f"Meeting {meeting_id} not found.")

        # 1. Fetch current transcript and summary
        chunks = supabase_service.get_transcript_chunks(meeting_id)
        summary = supabase_service.get_summary(meeting_id)

        if not chunks:
            raise ValueError("No transcript available to discuss. Analyze the meeting first.")

        # 2. Build Context
        transcript_text = "\n".join([
            f"{c['speaker']} [{c['start_time']:.2f}s]: {c['text']}"
            for c in chunks
        ])
        
        summary_text = ""
        if summary:
            summary_text = f"Summary: {summary.get('tldr', '')}\nDecisions: {summary.get('key_decisions', [])}"

        system_instruction = (
            "You are an AI assistant helping a user analyze a meeting.\n"
            "Here is the context of the meeting:\n\n"
            f"--- SUMMARY ---\n{summary_text}\n\n"
            f"--- FULL TRANSCRIPT ---\n{transcript_text}\n\n"
            "Use ONLY this context to answer the user's questions. "
            "If they ask something unrelated to the meeting, politely decline and refocus on the meeting content."
        )

        # 3. Format messages for Gemini ChatSession
        # Gemini expects history as: [{'role': 'user'|'model', 'parts': ['text']}]
        history = []
        for msg in messages[:-1]:  # all but the last message
            role = "model" if msg["role"] == "assistant" else "user"
            history.append({"role": role, "parts": [msg["content"]]})
        
        latest_message = messages[-1]["content"]

        print(f"[Chatbot] Received query for meeting {meeting_id}: {latest_message[:50]}...")
        
        # Override the model initialization to pass the system_instruction directly
        model_with_sys = genai.GenerativeModel(
            'gemini-2.5-flash',
            system_instruction=system_instruction
        )
        
        chat_session = model_with_sys.start_chat(history=history)
        response = chat_session.send_message(latest_message)
        
        return response.text

gemini_chatbot_service = GeminiChatbotService()
