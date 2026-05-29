export const SERIAL_OPTIONS = {
  baudRate: 57600,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  rtscts: false,
};

export const FRAME_OPTIONS = {
  mode: "interByteTimeout",
  responseIdleMs: 80,
};

export const DEFAULT_REQUEST_HEX = "AA 01 00 00 55";
export const REQUEST_TIMEOUT_MS = 2000;
export const MAX_LOG_ENTRIES = 500;
export const SYSTEM_OPTIONS = Array.from({ length: 60 }, (_, index) => String(index + 1));
