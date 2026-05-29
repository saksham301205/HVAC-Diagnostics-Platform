import { describe, expect, it } from "vitest";

import {
  validateConnectPayload,
  validateSendFramePayload,
} from "../serial-ipc-validation.js";

describe("serial IPC validation", () => {
  it("accepts a connect payload with a non-empty path", () => {
    expect(validateConnectPayload({ path: "COM3" })).toBeNull();
  });

  it("rejects connect payloads without a non-empty path", () => {
    expect(validateConnectPayload()).toBe("Invalid path");
    expect(validateConnectPayload({ path: "" })).toBe("Invalid path");
    expect(validateConnectPayload({ path: "   " })).toBe("Invalid path");
    expect(validateConnectPayload({ path: 123 })).toBe("Invalid path");
  });

  it("accepts valid HEX send payloads", () => {
    expect(validateSendFramePayload({ frameHex: "AA 01 00 55" })).toBeNull();
  });

  it("rejects invalid HEX send payloads", () => {
    expect(validateSendFramePayload()).toBe("Invalid frameHex");
    expect(validateSendFramePayload({ frameHex: "" })).toBe("Invalid frameHex");
    expect(validateSendFramePayload({ frameHex: "AA 0" })).toBe("Invalid frameHex");
    expect(validateSendFramePayload({ frameHex: "GG" })).toBe("Invalid frameHex");
  });
});
