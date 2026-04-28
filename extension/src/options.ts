const wsUrlInput = document.getElementById('ws-url') as HTMLInputElement | null;
const dashboardUrlInput = document.getElementById('dashboard-url') as HTMLInputElement | null;
const saveBtn = document.getElementById('save-btn') as HTMLButtonElement | null;
const statusEl = document.getElementById('status') as HTMLDivElement | null;

// Load current settings
chrome.storage.sync.get(['wsUrl', 'dashboardUrl'], (result) => {
  if (result.wsUrl && wsUrlInput) {
    wsUrlInput.value = result.wsUrl as string;
  }
  if (result.dashboardUrl && dashboardUrlInput) {
    dashboardUrlInput.value = result.dashboardUrl as string;
  }
});

if (saveBtn) {
  saveBtn.addEventListener('click', () => {
    if (!wsUrlInput || !dashboardUrlInput) return;

    const wsUrl = wsUrlInput.value;
    const dashboardUrl = dashboardUrlInput.value;

    chrome.storage.sync.set({ wsUrl, dashboardUrl }, () => {
      if (statusEl) {
        statusEl.innerText = 'Settings saved successfully!';
        statusEl.style.display = 'block';
        statusEl.className = 'status status-success';

        setTimeout(() => {
          statusEl.style.display = 'none';
        }, 3000);
      }
    });
  })
}
