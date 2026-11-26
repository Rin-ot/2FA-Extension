// Helper functions to handle WebAuthn (Passkeys) for Windows Hello integration

// Utility to convert ArrayBuffer to base64url string
function bufferToBase64url(buffer) {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (let charCode of bytes) {
    str += String.fromCharCode(charCode);
  }
  const base64String = btoa(str);
  return base64String.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Utility to convert base64url string to ArrayBuffer
function base64urlToBuffer(base64url) {
  const padding = '='.repeat((4 - base64url.length % 4) % 4);
  const base64 = (base64url + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

// Register a new Passkey
async function registerPasskey(username) {
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  
  const userId = new Uint8Array(16);
  window.crypto.getRandomValues(userId);

  const publicKeyCredentialCreationOptions = {
    challenge: challenge,
    rp: {
      name: "2FA Autofill Extension",
      // RP ID will default to the extension's host ID
    },
    user: {
      id: userId,
      name: username,
      displayName: username,
    },
    pubKeyCredParams: [
      { alg: -7, type: "public-key" },  // ES256
      { alg: -257, type: "public-key" } // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: "platform", // Force local authenticator (Windows Hello)
      userVerification: "required" // Require biometric or PIN
    },
    timeout: 60000,
    attestation: "none"
  };

  try {
    const credential = await navigator.credentials.create({
      publicKey: publicKeyCredentialCreationOptions
    });
    
    // Store the credential ID so we can verify against it later
    const credentialId = bufferToBase64url(credential.rawId);
    await chrome.storage.local.set({ passkeyId: credentialId });
    return true;
  } catch (err) {
    console.error("Error registering passkey:", err);
    return false;
  }
}

// Verify existing Passkey
async function verifyPasskey() {
  const data = await chrome.storage.local.get('passkeyId');
  if (!data.passkeyId) {
    throw new Error("No passkey registered. Please run setup first.");
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const publicKeyCredentialRequestOptions = {
    challenge: challenge,
    allowCredentials: [{
      id: base64urlToBuffer(data.passkeyId),
      type: 'public-key',
      transports: ['internal']
    }],
    userVerification: 'required',
    timeout: 60000
  };

  try {
    const assertion = await navigator.credentials.get({
      publicKey: publicKeyCredentialRequestOptions
    });
    return !!assertion;
  } catch (err) {
    console.error("Error verifying passkey:", err);
    return false;
  }
}

export { registerPasskey, verifyPasskey };
