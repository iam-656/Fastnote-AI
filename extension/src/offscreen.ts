import { MessageType } from './types';
import { createClient } from '@supabase/supabase-js';

const BACKEND_URL = 'http://localhost:8000';
const SUPABASE_URL = 'https://pkimxjsezisymekpcvuu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBraW14anNlemlzeW1la3BjdnV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3NzYwNzMsImV4cCI6MjA5MjM1MjA3M30.7fLuqCzWa2CnFfdtMpV0is0cR5uzUfKYeITTCrMqPA4';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let mediaRecorder: MediaRecorder | null = null;
let recordedChunks: Blob[] = [];
let audioContext: AudioContext | null = null;
let tabStreamRef: MediaStream | null = null;
let currentMeetingId: string | null = null;
let startTimestamp: number = 0;

chrome.runtime.onMessage.addListener(async (message) => {
  if (message.target !== 'offscreen') return;

  switch (message.type) {
    case MessageType.START_RECORDING:
      await startCapture(message.payload.streamId, message.payload.meetingId);
      break;
    case MessageType.STOP_RECORDING:
      stopCapture();
      break;
  }
});

async function startCapture(streamId: string, meetingId: string) {
  try {
    stopCaptureResources(); // clean up any lingering state
    recordedChunks = [];
    currentMeetingId = meetingId;
    startTimestamp = Date.now();

    // Capture the tab's audio+video stream using the stream ID from tabCapture
    const tabStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        // @ts-ignore — Chrome-specific constraint for tab capture
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId,
        },
      },
      video: {
        // @ts-ignore — Chrome-specific constraint for tab capture
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId,
          maxWidth: 1280,
          maxHeight: 720,
          maxFrameRate: 15,
        },
      },
    });

    tabStreamRef = tabStream;

    // Route audio back to speakers so the user still hears the meeting
    audioContext = new AudioContext();
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }
    const tabSource = audioContext.createMediaStreamSource(tabStream);
    tabSource.connect(audioContext.destination);

    // Use optimal browser-based compression as requested
    const mimeType = 'video/webm; codecs=vp9';
    console.log(`[Fastnote Offscreen] Using MIME type: ${mimeType}`);

    mediaRecorder = new MediaRecorder(tabStream, { 
      mimeType,
      videoBitsPerSecond: 800000 // 800 kbps
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      console.log(`[Fastnote Offscreen] Recording stopped. ${recordedChunks.length} chunks collected.`);
      // Upload directly from offscreen — do NOT pass ArrayBuffer through message bus
      uploadVideoDirectly(mimeType);
    };

    // Collect data every 1 second
    mediaRecorder.start(1000);
    console.log('[Fastnote Offscreen] Recording started — tab video+audio captured.');
  } catch (error: any) {
    console.error('[Fastnote Offscreen] capture error:', error.name, '-', error.message);
    chrome.runtime.sendMessage({
      type: MessageType.UPLOAD_ERROR,
      payload: { error: error.message },
    });
  }
}

function stopCapture() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    // onstop handler fires after stop() and triggers the upload
    mediaRecorder.stop();
  } else {
    // MediaRecorder never started (e.g. permission error) — still clean up
    stopCaptureResources();
    window.close();
  }
}

function stopCaptureResources() {
  if (tabStreamRef) {
    tabStreamRef.getTracks().forEach((t) => t.stop());
    tabStreamRef = null;
  }
  if (audioContext) {
    audioContext.close().catch(() => undefined);
    audioContext = null;
  }
}

function getSupportedMimeType(): string {
  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return 'video/webm';
}

/**
 * Upload the recorded blob directly from the offscreen document via fetch().
 *
 * WHY: chrome.runtime.sendMessage() serialises payloads as JSON.
 * ArrayBuffer is NOT JSON-serialisable — it becomes an empty object {},
 * which results in a 2-byte corrupt file being uploaded to the backend.
 * Uploading here avoids the message bus entirely and sends the real binary.
 */
async function uploadVideoDirectly(mimeType: string) {
  const mid = currentMeetingId;

  if (!mid) {
    console.warn('[Fastnote Offscreen] No meeting ID — cannot upload.');
    stopCaptureResources();
    window.close();
    return;
  }

  if (recordedChunks.length === 0) {
    console.warn('[Fastnote Offscreen] No chunks recorded — nothing to upload.');
    stopCaptureResources();
    window.close();
    return;
  }

  const blob = new Blob(recordedChunks, { type: mimeType });
  const durationSeconds = Math.round((Date.now() - startTimestamp) / 1000);
  console.log(`[Fastnote Offscreen] Video blob ready: ${blob.size} bytes, ${durationSeconds}s — uploading directly…`);

  const ext = mimeType.includes('webm') ? 'webm' : 'mp4';
  const file = new File([blob], `recording.${ext}`, { type: mimeType });

  const filePath = `${mid}/recording.${ext}`;

  try {
    const { data, error } = await supabase.storage
      .from('meeting-recordings')
      .upload(filePath, blob, {
        contentType: mimeType,
        upsert: true
      });

    if (error) {
      throw new Error(`Supabase upload failed: ${error.message}`);
    }

    const videoUrl = filePath;
    console.log('[Fastnote Offscreen] Upload complete. video_url:', videoUrl);

    // Update meeting row with storage path and status
    await fetch(`${BACKEND_URL}/api/meetings/${mid}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
         status: 'processing', 
         video_url: videoUrl,
         duration_seconds: durationSeconds 
      }),
    });

    // Notify background/popup via a lightweight JSON-safe message
    chrome.runtime.sendMessage({
      type: MessageType.UPLOAD_DONE,
      payload: { meetingId: mid, videoUrl },
    });
  } catch (error: any) {
    console.error('[Fastnote Offscreen] Upload error:', error.message);

    // Try to mark the meeting as done so it still appears in the dashboard
    try {
      await fetch(`${BACKEND_URL}/api/meetings/${mid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'done', duration_seconds: durationSeconds }),
      });
    } catch (_) { /* ignore */ }

    chrome.runtime.sendMessage({
      type: MessageType.UPLOAD_ERROR,
      payload: { meetingId: mid, error: error.message },
    });
  } finally {
    stopCaptureResources();
    // Give the message a moment to reach the background before the doc closes
    setTimeout(() => window.close(), 1000);
  }
}
