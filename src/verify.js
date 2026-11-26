import { verifyPasskey } from './auth.js';

document.addEventListener('DOMContentLoaded', async () => {
  const statusEl = document.getElementById('status');
  const params = new URLSearchParams(window.location.search);
  const domain = params.get('domain');
  const username = params.get('username');

  try {
    const success = await verifyPasskey();
    if (success) {
      statusEl.textContent = 'Verified! Generating code...';
      
      // Fetch the secret key for this domain and username
      const data = await chrome.storage.local.get('accounts');
      const accounts = data.accounts || [];
      const account = accounts.find(a => a.domain === domain && a.username === username);
      
      if (account) {
        // Generate TOTP
        const totp = new window.OTPAuth.TOTP({
          issuer: account.domain,
          label: account.username,
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
          secret: window.OTPAuth.Secret.fromBase32(account.secret)
        });
        
        const code = totp.generate();
        
        // Send back to background script
        chrome.runtime.sendMessage({
          action: 'auth_success',
          code: code,
          domain: domain,
          username: username
        });
      } else {
        chrome.runtime.sendMessage({ action: 'auth_failed', error: 'Account not found' });
      }
    } else {
      chrome.runtime.sendMessage({ action: 'auth_failed', error: 'Verification failed' });
    }
  } catch (err) {
    console.error(err);
    chrome.runtime.sendMessage({ action: 'auth_failed', error: err.message });
  }

  // Close the popup after a brief delay
  setTimeout(() => {
    window.close();
  }, 500);
});
