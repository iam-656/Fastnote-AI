import { MessageType, Message } from './types';
import './overlay.css';

let overlay: HTMLDivElement | null = null;
let transcriptArea: HTMLDivElement | null = null;

function createOverlay() {
  overlay = document.createElement('div');
  overlay.id = 'ai-notetaker-overlay';
  overlay.innerHTML = `
    <div class="header">
      <span class="title">AI Notetaker</span>
      <div class="recording-dot"></div>
      <button id="hide-overlay">Hide</button>
    </div>
    <div id="transcript-area" class="transcript-area"></div>
  `;
  document.body.appendChild(overlay);

  const hideBtn = overlay.querySelector('#hide-overlay');
  hideBtn?.addEventListener('click', () => {
    if (overlay) overlay.style.display = 'none';
  });

  transcriptArea = overlay.querySelector('#transcript-area');
}

chrome.runtime.onMessage.addListener((message: Message) => {
  if (message.type === MessageType.TRANSCRIPT_CHUNK) {
    if (!overlay) createOverlay();
    appendTranscript(message.payload);
  } else if (message.type === MessageType.RECORDING_STARTED) {
    if (!overlay) createOverlay();
    if (overlay) overlay.style.display = 'block';
  } else if (message.type === MessageType.RECORDING_STOPPED) {
    if (overlay) overlay.style.display = 'none';
  }
});

function appendTranscript(chunk: { speaker: string, text: string }) {
  if (!transcriptArea) return;

  const line = document.createElement('div');
  line.className = 'transcript-line';
  line.innerHTML = `<span class="speaker">${chunk.speaker}:</span> ${chunk.text}`;
  
  transcriptArea.appendChild(line);
  transcriptArea.scrollTop = transcriptArea.scrollHeight;
}
