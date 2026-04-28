import traceback
import json
from fastapi import FastAPI, UploadFile, File, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.core.config import settings
from app.utils.ml_utils import compute_edit_distance, compute_action_item_accuracy
from app.services.supabase_service import supabase_service
from app.services.gemini_multimodal_service import gemini_multimodal_service
from app.services.gemini_translation_service import gemini_translation_service
from app.services.gemini_chatbot_service import gemini_chatbot_service
from app.services.summary_refinement_service import summary_refinement_service
from app.ml.embeddings import search_similar

app = FastAPI(title=settings.PROJECT_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global error handler ───────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[ERROR] Unhandled exception on {request.url}: {exc}")
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
        headers={"Access-Control-Allow-Origin": "*"},
    )


# ── Health ─────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"message": "Fastnote AI Backend is running"}


# ── Create Meeting ─────────────────────────────────────────────────────────────
class CreateMeetingRequest(BaseModel):
    title: str
    user_id: str | None = None


@app.post("/api/meetings")
async def create_meeting(body: CreateMeetingRequest):
    """
    Called by the Chrome extension right before recording starts.
    Creates a meeting row with status='recording' and returns its ID.
    """
    try:
        meeting = supabase_service.create_meeting(title=body.title, user_id=body.user_id)
        print(f"[API] Meeting created: {meeting['id']} — '{body.title}'")
        return meeting
    except Exception as e:
        print(f"[API] create_meeting error: {e}")
        raise


# ── PATCH Meeting ──────────────────────────────────────────────────────────────
class PatchMeetingRequest(BaseModel):
    status: str | None = None
    video_url: str | None = None
    duration_seconds: int | None = None


@app.patch("/api/meetings/{meeting_id}")
async def patch_meeting(meeting_id: str, body: PatchMeetingRequest):
    """Generic partial update for a meeting (status, video_url, duration, etc.)."""
    fields = {k: v for k, v in body.model_dump().items() if v is not None}
    if not fields:
        return {"detail": "Nothing to update"}
    supabase_service.update_meeting_fields(meeting_id, fields)
    return {"id": meeting_id, **fields}


# ── DELETE Meeting ─────────────────────────────────────────────────────────────
@app.delete("/api/meetings/{meeting_id}")
async def delete_meeting(meeting_id: str):
    """Deletes a meeting and its associated files."""
    success = supabase_service.delete_meeting(meeting_id)
    if not success:
        return JSONResponse(status_code=500, content={"detail": "Failed to delete meeting"})
    return {"id": meeting_id, "deleted": True}


# ── Get Signed Video URL ───────────────────────────────────────────────────────
@app.get("/api/meetings/{meeting_id}/video-url")
async def get_video_url(meeting_id: str):
    """
    Returns a short-lived signed URL for the meeting's video so the frontend
    can render it in a <video> element without exposing storage credentials.
    """
    meeting = supabase_service.get_meeting(meeting_id)
    if not meeting or not meeting.get("video_url"):
        return JSONResponse(status_code=404, content={"detail": "No video found for this meeting"})

    signed_url = supabase_service.get_signed_url(meeting["video_url"])
    if not signed_url:
        return JSONResponse(status_code=500, content={"detail": "Could not generate signed URL"})

    return {"signed_url": signed_url}


# ── Analyze (Gemini Multimodal API) ──────────────────────────────────────────
@app.post("/api/meetings/{meeting_id}/analyze")
async def analyze_meeting(meeting_id: str, language: str = "English"):
    """
    On-demand AI analysis trigger.
    Downloads the stored video, uploads it to Gemini File API, and processes the
    meeting to generate both transcript chunks and an AI summary natively in the target language.
    """
    print(f"[API] Analysis requested for meeting {meeting_id} in {language}")
    try:
        result = await gemini_multimodal_service.process_meeting(meeting_id, target_language=language)
        return result
    except ValueError as e:
        # Missing video or meeting — user-facing error
        return JSONResponse(status_code=400, content={"detail": str(e)})
    except Exception as e:
        print(f"[API] Analysis error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Translate (Gemini Text-to-Text) ────────────────────────────────────────────
@app.post("/api/meetings/{meeting_id}/translate")
async def translate_meeting(meeting_id: str, language: str):
    """
    Translates an existing transcript and summary into a new language without re-analyzing the video.
    """
    print(f"[API] Translation requested for meeting {meeting_id} to {language}")
    try:
        result = await gemini_translation_service.translate_meeting(meeting_id, target_language=language)
        return result
    except ValueError as e:
        return JSONResponse(status_code=400, content={"detail": str(e)})
    except Exception as e:
        print(f"[API] Translation error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Chatbot (Gemini Chat API) ──────────────────────────────────────────────────
class ChatRequest(BaseModel):
    messages: list[dict]

@app.get("/api/meetings/{meeting_id}/chat")
async def get_chat_history(meeting_id: str):
    """
    Returns the persistent chat history for a meeting.
    """
    meeting = supabase_service.get_meeting(meeting_id)
    if not meeting:
        return JSONResponse(status_code=404, content={"detail": "Meeting not found"})
        
    chat_history = meeting.get("chat_history") or []
    # If empty, return default greeting
    if not chat_history:
        chat_history = [{"role": "assistant", "content": "Hi! Ask me anything about this meeting."}]
        
    return {"messages": chat_history}

@app.post("/api/meetings/{meeting_id}/chat")
async def chat_meeting(meeting_id: str, body: ChatRequest):
    """
    Provides a contextual chat interface over the meeting transcript and summary.
    Saves the full history to the database.
    """
    try:
        reply = await gemini_chatbot_service.chat(meeting_id, messages=body.messages)
        
        # Build the updated history array and save it
        updated_messages = body.messages + [{"role": "assistant", "content": reply}]
        supabase_service.update_chat_history(meeting_id, updated_messages)
        
        return {"reply": reply}
    except ValueError as e:
        return JSONResponse(status_code=400, content={"detail": str(e)})
    except Exception as e:
        print(f"[API] Chat error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Feedback (ML Pipeline) ─────────────────────────────────────────────────────
class FeedbackRequest(BaseModel):
    rating: int
    edited_summary: dict | None = None
    edited_action_items: list | None = None

@app.post("/api/meetings/{meeting_id}/feedback")
async def submit_feedback(meeting_id: str, body: FeedbackRequest):
    """
    Saves user feedback and computes edit distance if the summary was modified.
    """
    try:
        feedback_data = {
            "user_feedback": body.rating
        }
        
        # If there are edits, calculate edit distance against the original AI summary
        if body.edited_summary or body.edited_action_items:
            summary = supabase_service.get_summary(meeting_id)
            if not summary:
                return JSONResponse(status_code=404, content={"detail": "Summary not found"})
                
            original_ai_str = json.dumps({
                "summary": summary.get("summary_ai", {}),
                "action_items": summary.get("action_items_ai", [])
            }, sort_keys=True)
            
            edited_str = json.dumps({
                "summary": body.edited_summary or summary.get("summary_ai", {}),
                "action_items": body.edited_action_items or summary.get("action_items_ai", [])
            }, sort_keys=True)
            
            distance = compute_edit_distance(original_ai_str, edited_str)
            
            if body.edited_summary:
                feedback_data["summary_user_edited"] = body.edited_summary
            if body.edited_action_items:
                feedback_data["action_items_user_fixed"] = body.edited_action_items
                
                # Calculate the specific action item accuracy via Python complex matcher
                ai_items = summary.get("action_items_ai", [])
                acc = compute_action_item_accuracy(ai_items, body.edited_action_items)
                feedback_data["action_item_accuracy"] = acc
                
            feedback_data["edit_distance"] = distance

        supabase_service.update_feedback(meeting_id, feedback_data)
        return {"status": "success", "feedback_saved": True, "edit_distance": feedback_data.get("edit_distance")}
    except Exception as e:
        print(f"[API] Feedback error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Semantic Search (pgvector) ─────────────────────────────────────────────────
@app.get("/api/search")
async def semantic_search(q: str, limit: int = 10, threshold: float = 0.5):
    """
    Performs a semantic vector search across transcript chunks.
    """
    if not q:
        return JSONResponse(status_code=400, content={"detail": "Query parameter 'q' is required."})
        
    try:
        results = search_similar(q, threshold=threshold, limit=limit)
        return {"query": q, "matches": results}
    except Exception as e:
        print(f"[API] Semantic search error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Summary Refinement ─────────────────────────────────────────────────────────
class RefineSummaryRequest(BaseModel):
    style: str = "executive"

@app.post("/api/meetings/{meeting_id}/refine")
async def refine_summary_api(meeting_id: str, body: RefineSummaryRequest):
    """
    Refines the original AI summary using the chosen stylistic mode and updates the DB.
    """
    try:
        summary_row = supabase_service.get_summary(meeting_id)
        if not summary_row or not summary_row.get("summary_ai"):
            return JSONResponse(status_code=404, content={"detail": "Original AI summary not found"})
            
        original_ai = {
            "tldr": summary_row["summary_ai"].get("tldr", ""),
            "bullet_summary": summary_row["summary_ai"].get("bullet_summary", []),
            "key_decisions": summary_row["summary_ai"].get("key_decisions", []),
            "action_items": summary_row.get("action_items_ai", [])
        }
        
        refined_data = await summary_refinement_service.refine_summary(original_ai, style=body.style)
        
        update_fields = {
            "tldr": refined_data.get("tldr", ""),
            "bullet_summary": refined_data.get("bullet_summary", []),
            "key_decisions": refined_data.get("key_decisions", []),
            "action_items": refined_data.get("action_items", []),
            "refinements_count": summary_row.get("refinements_count", 0) + 1
        }
        
        supabase_service.update_summary_fields(meeting_id, update_fields)
        return {"status": "success", "refined_summary": update_fields, "style": body.style}
        
    except Exception as e:
        print(f"[API] Refinement error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ── Evaluation Metrics ─────────────────────────────────────────────────────────
@app.get("/api/metrics")
async def get_metrics():
    """
    Fetches the high-performance computed evaluation metrics directly from the DB.
    """
    try:
        res = supabase_service.client.rpc("get_evaluation_metrics").execute()
        if res.data and len(res.data) > 0:
            return {"status": "success", "metrics": res.data[0]}
        return {"status": "success", "metrics": {}}
    except Exception as e:
        print(f"[API] Metrics error: {e}")
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"detail": str(e)})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
