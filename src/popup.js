import { verifyPasskey } from './auth.js';

document.addEventListener('DOMContentLoaded', async () => {
  const accountList = document.getElementById('accountList');
  const addBtn = document.getElementById('addBtn');
  const domainInput = document.getElementById('domain');
  const usernameInput = document.getElementById('username');
  const secretInput = document.getElementById('secret');
  const setupWarning = document.getElementById('setupWarning');
  const unlockBtn = document.getElementById('unlockBtn');

  let isUnlocked = false;
  let timerInterval = null;

  // Check if Windows Hello is set up
  const data = await chrome.storage.local.get(['passkeyId', 'accounts']);
  if (!data.passkeyId) {
    setupWarning.style.display = 'block';
    setupWarning.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('src/setup.html') });
    });
  }

  let accounts = data.accounts || [];
  renderAccounts();

  // Enable autofill on the current tab (activeTab: the toolbar click that
  // opened this popup is the user gesture that grants temporary access).
  const enableBtn = document.getElementById('enableBtn');
  const enableStatus = document.getElementById('enableStatus');
  enableBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) throw new Error('No active tab.');
      await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['src/content.css'] });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/jsQR.js', 'src/content.js'] });
      enableStatus.textContent = 'Autofill enabled on this tab. Click a 2FA code field on the page.';
    } catch (e) {
      enableStatus.textContent = 'Could not enable autofill on this page (' + e.message + ')';
    }
  });

  unlockBtn.addEventListener('click', async () => {
    try {
      unlockBtn.textContent = 'Verifying...';
      unlockBtn.disabled = true;
      const success = await verifyPasskey();
      if (success) {
        isUnlocked = true;
        unlockBtn.style.display = 'none';
        renderAccounts();
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(updateCodes, 1000);
      } else {
        unlockBtn.textContent = '🔓 Unlock Vault';
        unlockBtn.disabled = false;
      }
    } catch (e) {
      alert('Verification failed: ' + e.message);
      unlockBtn.textContent = '🔓 Unlock Vault';
      unlockBtn.disabled = false;
    }
  });

  function updateCodes() {
    if (!isUnlocked) return;
    const codeElements = document.querySelectorAll('.code-display');
    codeElements.forEach((el, index) => {
      const acc = accounts[index];
      if (acc) {
        const totp = new window.OTPAuth.TOTP({
          issuer: acc.domain,
          label: acc.username,
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
          secret: window.OTPAuth.Secret.fromBase32(acc.secret)
        });
        const newCode = totp.generate();
        // Insert a space in the middle for readability
        el.textContent = newCode.slice(0, 3) + ' ' + newCode.slice(3);
      }
    });
  }

  function renderAccounts() {
    accountList.innerHTML = '';
    if (accounts.length === 0) {
      accountList.innerHTML = '<div style="text-align: center; color: var(--text-muted); font-size: 13px; margin-top: 20px;">No accounts saved yet.</div>';
      return;
    }

    accounts.forEach((acc, index) => {
      const item = document.createElement('div');
      item.className = 'account-item';
      
      let codeHtml = '';
      if (isUnlocked) {
        const totp = new window.OTPAuth.TOTP({
          issuer: acc.domain,
          label: acc.username,
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
          secret: window.OTPAuth.Secret.fromBase32(acc.secret)
        });
        const code = totp.generate();
        const displayCode = code.slice(0, 3) + ' ' + code.slice(3);
        codeHtml = `<div class="code-display blur-code">${displayCode}</div>`;
      }

      item.innerHTML = `
        <div class="account-info">
          <div class="account-domain">${acc.domain}</div>
          <div class="account-user">${acc.username}</div>
          ${codeHtml}
        </div>
        <button class="delete-btn" data-index="${index}" title="Delete">🗑️</button>
      `;
      accountList.appendChild(item);
    });

    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const idx = parseInt(e.target.dataset.index, 10);
        accounts.splice(idx, 1);
        await chrome.storage.local.set({ accounts });
        renderAccounts();
      });
    });
  }

  addBtn.addEventListener('click', async () => {
    const domain = domainInput.value.trim().toLowerCase();
    const username = usernameInput.value.trim();
    const secret = secretInput.value.trim().replace(/\s+/g, '').toUpperCase();

    if (!domain || !username || !secret) {
      alert("Please fill all fields.");
      return;
    }

    try {
      // Validate secret
      new window.OTPAuth.TOTP({ secret: window.OTPAuth.Secret.fromBase32(secret) });
    } catch (e) {
      alert("Invalid TOTP Secret Key.");
      return;
    }

    // Check for duplicates
    if (accounts.some(a => a.domain === domain && a.username === username)) {
      alert("This account already exists.");
      return;
    }

    accounts.push({ domain, username, secret });
    await chrome.storage.local.set({ accounts });
    
    domainInput.value = '';
    usernameInput.value = '';
    secretInput.value = '';
    renderAccounts();
  });
});
