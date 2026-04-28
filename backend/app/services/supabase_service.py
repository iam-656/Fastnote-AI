from supabase import create_client, Client
from app.core.config import settings

class SupabaseService:
    def __init__(self):
        self.client: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

    # ── Meetings ──────────────────────────────────────────────────────────────

    def create_meeting(self, title: str, user_id: str | None = None):
        """
        Creates a meeting record with status 'recording'.
        user_id is optional — extension calls this without auth context.
        """
        payload: dict = {
            "title": title,
            "status": "recording",
        }
        if user_id:
            payload["user_id"] = user_id

        data = self.client.table("meetings").insert(payload).execute()
        return data.data[0]

    def update_meeting_status(self, meeting_id: str, status: str):
        self.client.table("meetings").update({
            "status": status
        }).eq("id", meeting_id).execute()

    def update_meeting_video_url(self, meeting_id: str, video_url: str, duration_seconds: int = 0):
        """Called after successful video upload to save the public storage path."""
        payload: dict = {
            "video_url": video_url,
            "status": "done",
        }
        if duration_seconds:
            payload["duration_seconds"] = duration_seconds
        self.client.table("meetings").update(payload).eq("id", meeting_id).execute()

    def update_meeting_fields(self, meeting_id: str, fields: dict):
        """Generic partial update for a meeting row."""
        self.client.table("meetings").update(fields).eq("id", meeting_id).execute()

    def update_chat_history(self, meeting_id: str, chat_history: list):
        """Updates the chat history JSON array for a meeting."""
        self.client.table("meetings").update({
            "chat_history": chat_history
        }).eq("id", meeting_id).execute()

    def get_meeting(self, meeting_id: str) -> dict | None:
        try:
            res = self.client.table("meetings").select("*").eq("id", meeting_id).single().execute()
            return res.data
        except Exception:
            return None

    def delete_meeting(self, meeting_id: str) -> bool:
        """Deletes a meeting and its associated video file from storage."""
        try:
            meeting = self.get_meeting(meeting_id)
            if meeting and meeting.get("video_url"):
                # Remove video from storage
                self.client.storage.from_("meeting-recordings").remove([meeting["video_url"]])
            
            # The database cascading deletes will handle transcript_chunks and summaries
            self.client.table("meetings").delete().eq("id", meeting_id).execute()
            return True
        except Exception as e:
            print(f"[API] Error deleting meeting {meeting_id}: {e}")
            return False

    # ── Transcript chunks ─────────────────────────────────────────────────────

    def add_transcript_chunk(self, meeting_id: str, speaker: str, text: str,
                             start_time: float, end_time: float, confidence: float = 1.0):
        self.client.table("transcript_chunks").insert({
            "meeting_id": meeting_id,
            "speaker": speaker,
            "text": text,
            "start_time": start_time,
            "end_time": end_time,
            "confidence": confidence,
        }).execute()

    def add_transcript_chunks_batch(self, chunks_data: list[dict]):
        """Bulk inserts chunks and their embeddings."""
        if not chunks_data:
            return
        self.client.table("transcript_chunks").insert(chunks_data).execute()

    def get_transcript_chunks(self, meeting_id: str) -> list:
        res = self.client.table("transcript_chunks")\
            .select("*")\
            .eq("meeting_id", meeting_id)\
            .order("start_time")\
            .execute()
        return res.data or []

    def has_transcript(self, meeting_id: str) -> bool:
        chunks = self.get_transcript_chunks(meeting_id)
        return len(chunks) > 0

    # ── Summaries ─────────────────────────────────────────────────────────────

    def save_summary(self, meeting_id: str, summary_data: dict):
        self.client.table("summaries").insert({
            "meeting_id": meeting_id,
            **summary_data,
        }).execute()

    def get_summary(self, meeting_id: str) -> dict | None:
        try:
            res = self.client.table("summaries")\
                .select("*")\
                .eq("meeting_id", meeting_id)\
                .single()\
                .execute()
            return res.data
        except Exception:
            return None

    def update_feedback(self, meeting_id: str, feedback_data: dict):
        """Updates the feedback and ML pipeline columns for a summary."""
        self.client.table("summaries").update(feedback_data).eq("meeting_id", meeting_id).execute()

    def update_summary_fields(self, meeting_id: str, fields: dict):
        """Generic partial update for a summary row."""
        self.client.table("summaries").update(fields).eq("meeting_id", meeting_id).execute()

    # ── Storage ───────────────────────────────────────────────────────────────

    def upload_video(self, meeting_id: str, file_bytes: bytes, content_type: str, ext: str = "webm") -> str:
        """
        Uploads video to Supabase Storage bucket 'meeting-recordings'.
        Returns the storage path (not a signed URL — frontend generates signed URLs).
        """
        path = f"{meeting_id}/recording.{ext}"
        self.client.storage.from_("meeting-recordings").upload(
            path=path,
            file=file_bytes,
            file_options={"content-type": content_type, "upsert": "true"},
        )
        return path

    def get_signed_url(self, path: str, expires_in: int = 3600) -> str:
        """Generate a signed URL for a private storage object."""
        res = self.client.storage.from_("meeting-recordings").create_signed_url(
            path=path,
            expires_in=expires_in,
        )
        return res.get("signedURL") or res.get("signedUrl") or ""

supabase_service = SupabaseService()
