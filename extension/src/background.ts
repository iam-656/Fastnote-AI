import { MessageType, Message } from './types';

const BACKEND_URL = 'http://localhost:8000';

let meetingId: string | null = null;
let meetTabId: number | null = null;

chrome.runtime.onMessage.addListener((message: Message, _sender, _sendResponse) => {
  switch (message.type) {
    case MessageType.START_RECORDING:
      startRecording(message.payload?.tabId, message.payload?.title);
      break;

    case MessageType.STOP_RECORDING:
      stopRecording();
      break;

    // UPLOAD_DONE / UPLOAD_ERROR come directly from the offscreen document.
    // The offscreen doc uploads the video itself — we just forward these
    // notifications to the popup.
    case MessageType.UPLOAD_DONE:
      chrome.runtime.sendMessage({ type: MessageType.UPLOAD_DONE, payload: message.payload });
      chrome.runtime.sendMessage({ type: MessageType.RECORDING_STOPPED });
      console.log('[Fastnote BG] Upload done. video_url:', message.payload?.videoUrl);
      break;

    case MessageType.UPLOAD_ERROR:
      chrome.runtime.sendMessage({ type: MessageType.UPLOAD_ERROR, payload: message.payload });
      chrome.runtime.sendMessage({ type: MessageType.RECORDING_STOPPED });
      console.error('[Fastnote BG] Upload error:', message.payload?.error);
      break;
  }
  // Return true to keep the channel open for async responses
  return true;
});

// ── Start ──────────────────────────────────────────────────────────────────────
async function startRecording(tabId: number, title: string) {
  try {
    meetTabId = tabId;

    // 1. Get the stream ID for the specific Meet tab (gives both audio + video)
    const streamId = await new Promise<string>((resolve, reject) => {
      chrome.tabCapture.getMediaStreamId({ targetTabId: tabId }, (id) => {
        if (chrome.runtime.lastError || !id) {
          reject(chrome.runtime.lastError?.message || 'Failed to get stream ID');
        } else {
          resolve(id);
        }
      });
    });

    // 2. Create a DB record for the meeting
    const meetingTitle = title || 'Google Meet Recording';
    let dbMeetingId: string | null = null;
    try {
      const res = await fetch(`${BACKEND_URL}/api/meetings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: meetingTitle }),
      });
      const json = await res.json();
      dbMeetingId = json.id;
      console.log('[Fastnote BG] Meeting created in DB:', dbMeetingId);
    } catch (e) {
      console.error('[Fastnote BG] Failed to create meeting in DB:', e);
    }

    meetingId = dbMeetingId || crypto.randomUUID();
    await chrome.storage.local.set({ meetingId, isRecording: true, startTime: Date.now() });

    // 3. Create / recreate offscreen document
    try {
      await chrome.offscreen.closeDocument();
    } catch (_) { /* no existing doc */ }

    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [chrome.offscreen.Reason.USER_MEDIA],
      justification: 'Capture tab video and audio for meeting recording',
    });

    // 4. Tell offscreen to start capturing (passes meetingId so it can upload directly)
    chrome.runtime.sendMessage({
      target: 'offscreen',
      type: MessageType.START_RECORDING,
      payload: { streamId, meetingId },
    });

    // 5. Notify popup
    chrome.runtime.sendMessage({ type: MessageType.RECORDING_STARTED, payload: { meetingId } });
    console.log('[Fastnote BG] Recording started for meeting:', meetingId);

  } catch (error) {
    console.error('[Fastnote BG] Error starting recording:', error);
  }
}

// ── Stop ───────────────────────────────────────────────────────────────────────
async function stopRecording() {
  // Tell offscreen doc to stop — it will upload directly then send UPLOAD_DONE/ERROR
  chrome.runtime.sendMessage({ target: 'offscreen', type: MessageType.STOP_RECORDING });
  await chrome.storage.local.set({ isRecording: false });
  meetTabId = null;
}
