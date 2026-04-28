import logging
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger("fastnote-ai")

def log_error(meeting_id: str, message: str, error: Exception = None):
    extra = {"meeting_id": meeting_id}
    if error:
        logger.error(f"Meeting {meeting_id}: {message} - Error: {error}", extra=extra)
    else:
        logger.error(f"Meeting {meeting_id}: {message}", extra=extra)

def log_info(meeting_id: str, message: str):
    logger.info(f"Meeting {meeting_id}: {message}")
