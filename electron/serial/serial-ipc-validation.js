import { isValidHexFrame } from "./frame-codec.js";

export function validateConnectPayload(config) {
  if (typeof config?.path !== "string" || config.path.trim().length === 0) {
    return "Invalid path";
  }

  return null;
}

export function validateSendFramePayload(payload) {
  if (!isValidHexFrame(payload?.frameHex)) {
    return "Invalid frameHex";
  }

  return null;
}
