import { MessageType } from './types';

const startBtn = document.getElementById('start-btn') as HTMLButtonElement | null;
const stopBtn = document.getElementById('stop-btn') as HTMLButtonElement | null;
const statusBadge = document.getElementById('status') as HTMLDivElement | null;
const recordingInfo = document.getElementById('recording-info') as HTMLDivElement | null;
const timerDisplay = document.getElementById('timer') as HTMLDivElement | null;
const notMeetMsg = document.getElementById('not-meet-msg') as HTMLDivElement | null;
const uploadStatus = document.getElementById('upload-status') as HTMLDivElement | null;

let timerInterval: ReturnType<typeof setInterval> | null = null;
let startTime: number = 0;
let activeTabId: number | null = null;
let activeTabTitle: string = '';

const authMsg = document.getElementById('auth-msg') as HTMLDivElement | null;
const mainContent = document.getElementById('main-content') as HTMLDivElement | null;

// --- Check authentication ---
chrome.cookies.get({ url: 'http://localhost:3000', name: 'sb-pkimxjsezisymekpcvuu-auth-token-code-verifier' }, (cookie) => {
  // We can check for standard supabase auth cookies. 
  // Another option is checking for the base auth token.
});
// A more robust check for Supabase SSR cookies is looking for the base token name.
chrome.cookies.getAll({ url: 'http://localhost:3000' }, (cookies) => {
  const isAuth = cookies.some(c => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'));
  if (!isAuth) {
    if (authMsg) authMsg.style.display = 'block';
    if (mainContent) mainContent.style.display = 'none';
  } else {
    checkGoogleMeet();
  }
});

// --- Check if active tab is a Google Meet call ---
function checkGoogleMeet() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  const url = tab?.url || '';
  const isMeet = url.startsWith('https://meet.google.com/') && url !== 'https://meet.google.com/';

  if (!isMeet) {
    if (notMeetMsg) notMeetMsg.style.display = 'block';
    if (startBtn) startBtn.style.display = 'none';
    if (stopBtn) stopBtn.style.display = 'none';
    return;
  }

  activeTabId = tab.id ?? null;
  activeTabTitle = tab.title || 'Google Meet Recording';

  // Restore state if already recording
  chrome.storage.local.get(['isRecording', 'startTime'], (result) => {
    if (result.isRecording) {
      updateUI('recording');
      startTime = typeof result.startTime === 'number' ? result.startTime : 0;
      startTimer();
    } else {
      updateUI('idle');
    }
  });
  });
}

// --- Button listeners ---
if (startBtn) {
  startBtn.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.runtime.sendMessage({
      type: MessageType.START_RECORDING,
      payload: { tabId: activeTabId, title: activeTabTitle }
    });
    updateUI('recording');
    startTimer();
  });
}

if (stopBtn) {
  stopBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: MessageType.STOP_RECORDING });
    updateUI('uploading');
    stopTimer();
  });
}

// --- Listen for background messages ---
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === MessageType.RECORDING_STARTED) {
    updateUI('recording');
    startTimer();
  } else if (message.type === MessageType.RECORDING_STOPPED) {
    // RECORDING_STOPPED is sent after upload completes/fails
    updateUI('idle');
    stopTimer();
  } else if (message.type === MessageType.UPLOAD_DONE) {
    showUploadStatus('✅ Recording saved! Open the dashboard to view it.', 'success');
    updateUI('idle');
    stopTimer();
  } else if (message.type === MessageType.UPLOAD_ERROR) {
    showUploadStatus('⚠️ Upload failed. Check the console for details.', 'error');
    updateUI('idle');
    stopTimer();
  }
});

type UIState = 'idle' | 'recording' | 'uploading';

function updateUI(state: UIState) {
  switch (state) {
    case 'recording':
      if (startBtn) startBtn.style.display = 'none';
      if (stopBtn) { stopBtn.style.display = 'block'; stopBtn.disabled = false; }
      if (statusBadge) {
        statusBadge.innerText = '● Active';
        statusBadge.className = 'status-badge status-recording';
      }
      if (recordingInfo) recordingInfo.style.display = 'block';
      break;

    case 'uploading':
      if (startBtn) startBtn.style.display = 'none';
      if (stopBtn) { stopBtn.style.display = 'block'; stopBtn.disabled = true; }
      if (statusBadge) {
        statusBadge.innerText = '⬆ Saving…';
        statusBadge.className = 'status-badge status-uploading';
      }
      if (recordingInfo) recordingInfo.style.display = 'block';
      break;

    case 'idle':
    default:
      if (startBtn) startBtn.style.display = 'block';
      if (stopBtn) { stopBtn.style.display = 'none'; stopBtn.disabled = false; }
      if (statusBadge) {
        statusBadge.innerText = 'Idle';
        statusBadge.className = 'status-badge';
      }
      if (recordingInfo) recordingInfo.style.display = 'none';
      break;
  }
}

function showUploadStatus(message: string, type: 'success' | 'error') {
  if (!uploadStatus) return;
  uploadStatus.innerText = message;
  uploadStatus.className = `upload-status upload-status-${type}`;
  uploadStatus.style.display = 'block';
  setTimeout(() => {
    if (uploadStatus) uploadStatus.style.display = 'none';
  }, 5000);
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  if (!startTime) startTime = Date.now();
  timerInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const seconds = Math.floor((elapsed / 1000) % 60);
    const minutes = Math.floor((elapsed / (1000 * 60)) % 60);
    if (timerDisplay) {
      timerDisplay.innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  startTime = 0;
  if (timerDisplay) timerDisplay.innerText = '00:00';
}
