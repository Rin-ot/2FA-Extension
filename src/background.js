// Background service worker

let activeAuthRequests = {};

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "scan_qr",
    title: "Scan 2FA QR Code",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "scan_qr") {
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
