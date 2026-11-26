// Content Script for 2FA Autofill (injected on demand via activeTab)
// Guard: injecting twice must not register listeners twice.
if (!window.__mfaAutofillLoaded) {
window.__mfaAutofillLoaded = true;

let currentTargetInput = null;
let currentDomain = window.location.hostname.replace(/^www\./, '');

// Heuristics to detect a 2FA input field
const mfaKeywords = ['totp', 'otp', '2fa', 'mfa', 'auth', 'verify', 'code', 'token'];

function isMfaInput(input) {
  if (input.type !== 'text' && input.type !== 'number' && input.type !== 'tel') return false;
  
  const name = (input.name || '').toLowerCase();
  const id = (input.id || '').toLowerCase();
  const placeholder = (input.placeholder || '').toLowerCase();
  
  const matchesKeyword = mfaKeywords.some(kw => name.includes(kw) || id.includes(kw) || placeholder.includes(kw));
  
  // Specific exclusions to avoid matching passwords or search bars
  const excludes = ['password', 'search', 'email', 'user'];
  const matchesExclude = excludes.some(ex => name.includes(ex) || id.includes(ex) || placeholder.includes(ex));

  return matchesKeyword && !matchesExclude;
}

// UI Injection
let overlay = null;

function createOverlay(accounts, inputElement) {
  if (overlay) {
    overlay.remove();
  }

  overlay = document.createElement('div');
  overlay.className = 'mfa-autofill-overlay';
  
  const header = document.createElement('div');
  header.className = 'mfa-autofill-header';
  header.textContent = 'Autofill 2FA (Windows Hello)';
  overlay.appendChild(header);

  accounts.forEach(username => {
    const item = document.createElement('div');
    item.className = 'mfa-autofill-item';
    item.textContent = username;
    item.addEventListener('mousedown', (e) => {
      e.preventDefault(); // Prevent input blur
      
      // Request auth
      chrome.runtime.sendMessage({
        action: 'request_auth',
        domain: currentDomain,
        username: username
      });
      
      // Update UI to show loading
      item.textContent = 'Waiting for Auth...';
      item.style.pointerEvents = 'none';
      item.style.opacity = '0.7';
    });
    overlay.appendChild(item);
  });

  document.body.appendChild(overlay);
  
  // Position overlay
  positionOverlay(inputElement);
}

function positionOverlay(inputElement) {
  if (!overlay) return;
  const rect = inputElement.getBoundingClientRect();
  overlay.style.top = `${window.scrollY + rect.bottom + 5}px`;
  overlay.style.left = `${window.scrollX + rect.left}px`;
}

function hideOverlay() {
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
}

// Event Listeners
document.addEventListener('focusin', (e) => {
  const target = e.target;
  if (target.tagName === 'INPUT' && isMfaInput(target)) {
    // Check if we have accounts for this domain
    chrome.runtime.sendMessage({ action: 'get_accounts', domain: currentDomain }, (response) => {
      if (response && response.accounts && response.accounts.length > 0) {
        currentTargetInput = target;
        createOverlay(response.accounts, target);
      }
    });
  }
});

document.addEventListener('focusout', (e) => {
  // Add a small delay so mousedown on overlay items can fire
  setTimeout(() => {
    if (document.activeElement !== currentTargetInput) {
      hideOverlay();
      currentTargetInput = null;
    }
  }, 200);
});

// Update position on resize/scroll
window.addEventListener('resize', () => {
  if (currentTargetInput) positionOverlay(currentTargetInput);
});

// Listen for the generated code from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'fill_code' && currentTargetInput) {
    currentTargetInput.value = message.code;
    
    // Dispatch events to trigger React/Vue state updates
    currentTargetInput.dispatchEvent(new Event('input', { bubbles: true }));
    currentTargetInput.dispatchEvent(new Event('change', { bubbles: true }));
    
    hideOverlay();
  } else if (message.action === 'auth_error') {
    alert('2FA Autofill Error: ' + message.error);
    hideOverlay();
  } else if (message.action === 'scan_qr') {
    if (!lastRightClickedImg && message.srcUrl) {
      lastRightClickedImg = Array.from(document.images).find(
        (img) => img.src === message.srcUrl || img.currentSrc === message.srcUrl
      ) || null;
    }
    scanQrCode();
  }
});

// QR Code Scanning
let lastRightClickedImg = null;

document.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'IMG') {
    lastRightClickedImg = e.target;
  } else {
    lastRightClickedImg = null;
  }
}, true);

function scanQrCode() {
  if (!lastRightClickedImg) {
    alert("Could not locate the right-clicked image.");
    return;
  }

  try {
    const canvas = document.createElement('canvas');
    const w = lastRightClickedImg.naturalWidth || lastRightClickedImg.width;
    const h = lastRightClickedImg.naturalHeight || lastRightClickedImg.height;
    
    if (w === 0 || h === 0) {
      alert("Image is not fully loaded yet.");
      return;
    }

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(lastRightClickedImg, 0, 0, w, h);
    
    const imageData = ctx.getImageData(0, 0, w, h);
    // jsQR is available globally because it's injected before content.js
    const code = window.jsQR(imageData.data, imageData.width, imageData.height);
    
    if (code && code.data) {
      handleScannedUrl(code.data);
    } else {
      alert("No valid QR code found in this image.");
    }
  } catch (e) {
    console.error(e);
    alert("Security Error: Could not read image pixels due to Cross-Origin restrictions.");
  }
}

function handleScannedUrl(url) {
  if (!url.startsWith('otpauth://totp/')) {
    alert("QR code does not contain a standard TOTP URL.");
    return;
  }

  try {
    // Example: otpauth://totp/GitHub:Rin-ot?secret=JBSWY3D...&issuer=GitHub
    const parsed = new URL(url);
    const path = decodeURIComponent(parsed.pathname); // e.g., //totp/GitHub:Rin-ot
    
    // Extract label (everything after //totp/)
    let label = path.replace('//totp/', '').replace('/totp/', '');
    let domain = parsed.searchParams.get('issuer') || '';
    let username = label;

    if (label.includes(':')) {
      const parts = label.split(':');
      if (!domain) domain = parts[0];
      username = parts.slice(1).join(':').trim();
    }

    domain = domain.toLowerCase().trim();
    const secret = parsed.searchParams.get('secret');

    if (!domain || !username || !secret) {
      alert("Missing required fields in the QR code (Domain/Issuer, Username, or Secret).");
      return;
    }

    if (confirm(`Do you want to add this 2FA account?\n\nDomain: ${domain}\nUsername: ${username}`)) {
      chrome.storage.local.get('accounts', (data) => {
        const accounts = data.accounts || [];
        
        // Check for duplicates
        if (accounts.some(a => a.domain === domain && a.username === username)) {
          alert("This account already exists in your vault.");
          return;
        }

        accounts.push({ domain, username, secret: secret.toUpperCase() });
        chrome.storage.local.set({ accounts }, () => {
          alert("Account added successfully! You can manage it from the extension popup.");
        });
      });
    }
  } catch (e) {
    console.error(e);
    alert("Failed to parse the QR code URL.");
  }
}


// If a 2FA field is already focused when this script is injected
// (e.g. via the popup's "Enable autofill" button), show the picker now.
if (document.activeElement && document.activeElement.tagName === 'INPUT' && isMfaInput(document.activeElement)) {
  const target = document.activeElement;
  chrome.runtime.sendMessage({ action: 'get_accounts', domain: currentDomain }, (response) => {
    if (response && response.accounts && response.accounts.length > 0) {
      currentTargetInput = target;
      createOverlay(response.accounts, target);
    }
  });
}

}
