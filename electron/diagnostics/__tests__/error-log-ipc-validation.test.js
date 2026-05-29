import { describe, expect, it } from "vitest";

import {
  UNIT_IDU,
  UNIT_ODU,
} from "../../../core/error-log-protocol/protocolConstants.js";
import { validateStartPayload } from "../error-log-ipc-validation.js";

describe("diagnostics IPC validation", () => {
  it("accepts valid error-log start payloads", () => {
    // When timeoutMs is omitted, the validator fills in the default (2000ms).
    expect(validateStartPayload({ systemId: 9, unitType: UNIT_ODU })).toEqual({
      systemId: 9,
      unitType: UNIT_ODU,
      timeoutMs: 2000,
    });

    expect(validateStartPayload({ systemId: 12, unitType: UNIT_IDU, timeoutMs: 5000 })).toEqual({
      systemId: 12,
      unitType: UNIT_IDU,
      timeoutMs: 5000,
    });

    // Edge: maximum allowed value.
    expect(validateStartPayload({ systemId: 1, unitType: UNIT_ODU, timeoutMs: 30_000 })).toEqual({
      systemId: 1,
      unitType: UNIT_ODU,
      timeoutMs: 30_000,
    });
  });

  it("rejects invalid system IDs", () => {
    expect(validateStartPayload()).toEqual({ error: "Invalid systemId" });
    expect(validateStartPayload({ systemId: 0, unitType: UNIT_ODU })).toEqual({
      error: "Invalid systemId",
    });
    expect(validateStartPayload({ systemId: 61, unitType: UNIT_ODU })).toEqual({
      error: "Invalid systemId",
    });
    expect(validateStartPayload({ systemId: "9", unitType: UNIT_ODU })).toEqual({
      error: "Invalid systemId",
    });
  });

  it("rejects invalid unit types", () => {
    expect(validateStartPayload({ systemId: 9, unitType: 0x02 })).toEqual({
      error: "Invalid unitType",
    });
    expect(validateStartPayload({ systemId: 9, unitType: "9" })).toEqual({
      error: "Invalid unitType",
    });
  });

  it("rejects invalid optional timeouts", () => {
    const errorMsg = "Invalid timeoutMs — must be an integer between 1000 and 30000.";

    // Below minimum (0 is rejected).
    expect(validateStartPayload({ systemId: 9, unitType: UNIT_ODU, timeoutMs: 0 })).toEqual({
      error: errorMsg,
    });

    // Below minimum (999ms is rejected).
    expect(validateStartPayload({ systemId: 9, unitType: UNIT_ODU, timeoutMs: 999 })).toEqual({
      error: errorMsg,
    });

    // Above maximum.
    expect(validateStartPayload({ systemId: 9, unitType: UNIT_ODU, timeoutMs: 31_000 })).toEqual({
      error: errorMsg,
    });

    // Non-integer string is rejected.
    expect(validateStartPayload({ systemId: 9, unitType: UNIT_ODU, timeoutMs: "500" })).toEqual({
      error: errorMsg,
    });
  });
});
