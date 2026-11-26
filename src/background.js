// Background service worker

let activeAuthRequests = {};

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "scan_qr",
    title: "Scan 2FA QR Code",
    contexts: ["image"]
  });
});

// Inject the autofill content script into a tab on demand.
// Requires (and is limited by) the activeTab grant from a user gesture
// (context-menu click or the popup's "Enable autofill" button flow).
async function injectAutofill(tabId) {
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ["src/content.css"]
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["src/jsQR.js", "src/content.js"]
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "scan_qr") {
    try {
      await injectAutofill(tab.id);
    } catch (e) {
      console.error("2FA Autofill: injection failed", e);
      return;
    }
    chrome.tabs.sendMessage(tab.id, {
      action: "scan_qr",
      srcUrl: info.srcUrl
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'get_accounts') {
    const domain = message.domain;
    chrome.storage.local.get('accounts', (data) => {
      const allAccounts = data.accounts || [];
      const matched = allAccounts.filter(a => a.domain === domain || domain.includes(a.domain));
      // Only return usernames to the content script for security
      const usernames = matched.map(a => a.username);
      sendResponse({ accounts: usernames });
    });
    return true; // async
  }

  if (message.action === 'request_auth') {
    const domain = message.domain;
    const username = message.username;
    const tabId = sender.tab.id;

    // Open verification popup
    const url = chrome.runtime.getURL(`src/verify.html?domain=${encodeURIComponent(domain)}&username=${encodeURIComponent(username)}`);
    
    chrome.windows.create({
      url: url,
      type: 'popup',
      width: 400,
      height: 300,
      focused: true
    }, (window) => {
      activeAuthRequests[window.id] = { tabId, domain, username };
    });
    
    sendResponse({ pending: true });
  }

  // Message from verify.js
  if (message.action === 'auth_success' || message.action === 'auth_failed') {
    const windowId = sender.tab.windowId;
    const request = activeAuthRequests[windowId];
    
    if (request) {
      if (message.action === 'auth_success') {
        chrome.tabs.sendMessage(request.tabId, {
          action: 'fill_code',
          code: message.code
        });
      } else {
        chrome.tabs.sendMessage(request.tabId, {
          action: 'auth_error',
          error: message.error
        });
      }
      delete activeAuthRequests[windowId];
    }
  }
});
