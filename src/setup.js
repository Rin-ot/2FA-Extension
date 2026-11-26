import { registerPasskey } from './auth.js';

document.addEventListener('DOMContentLoaded', async () => {
  const btn = document.getElementById('setupBtn');
  const statusEl = document.getElementById('status');

  // Check if already registered
  const data = await chrome.storage.local.get('passkeyId');
  if (data.passkeyId) {
    btn.textContent = 'Already Configured';
    btn.disabled = true;
    statusEl.textContent = 'Windows Hello is already set up.';
    statusEl.className = 'status success';
    return;
  }

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    statusEl.textContent = 'Prompting Windows Hello...';
    statusEl.className = 'status';

    const success = await registerPasskey('2FA_User');
    if (success) {
      statusEl.textContent = 'Setup successful! You can close this tab.';
      statusEl.className = 'status success';
    } else {
      statusEl.textContent = 'Setup failed. Please try again.';
      statusEl.className = 'status error';
      btn.disabled = false;
    }
  });
});
