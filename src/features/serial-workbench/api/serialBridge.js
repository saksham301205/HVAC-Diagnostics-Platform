export function getSerialBridge() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.vrfSerial ?? null;
}

export function createRequestId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
