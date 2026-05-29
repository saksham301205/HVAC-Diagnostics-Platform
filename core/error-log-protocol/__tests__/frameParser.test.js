import { describe, expect, it } from "vitest";

import {
  ODU_FIRST_RECORD_DECODED,
  ODU_UPLOAD_FRAME,
  REQUEST_FRAMES,
} from "../fixtures/protocolFixtures.js";
import { parseFrame } from "../frameParser.js";
import { decodeOduRecord } from "../oduRecordDecoder.js";
import { FRAME_PARSE_REASONS, ODU_RECORD_LENGTH, UNIT_ODU } from "../protocolConstants.js";

describe("parseFrame", () => {
  it("parses a valid request frame", () => {
    const parsed = parseFrame(REQUEST_FRAMES[0]);

    expect(parsed).toMatchObject({
      cmd: "EL",
      systemId: 1,
      unitType: UNIT_ODU,
      pageNumber: 0,
      isRequest: true,
      isUpload: false,
      frameLength: 9,
      bodyLength: 4,
      crcDeclared: "7477",
      crcComputed: 0x7477,
      crcValid: true,
      body: "0100",
    });
  });

  it("parses a valid upload frame", () => {
    const parsed = parseFrame(ODU_UPLOAD_FRAME);

    expect(parsed).toMatchObject({
      systemId: 1,
      unitType: UNIT_ODU,
      pageNumber: 0,
      isRequest: false,
      isUpload: true,
      crcValid: true,
      frameLength: 0x384,
      recordCount: 10,
    });

    const firstRecord = decodeOduRecord(parsed.recordPayload.slice(0, ODU_RECORD_LENGTH), 0);
    expect(firstRecord).toMatchObject(ODU_FIRST_RECORD_DECODED);
  });

  it("marks a bit-flipped CRC invalid without throwing", () => {
    const parsed = parseFrame(REQUEST_FRAMES[0].replace("7477", "7476"));

    expect(parsed.error).toBeUndefined();
    expect(parsed.crcDeclared).toBe("7476");
    expect(parsed.crcComputed).toBe(0x7477);
    expect(parsed.crcValid).toBe(false);
  });

  it("does not decode records when CRC validation fails", () => {
    const parsed = parseFrame(ODU_UPLOAD_FRAME.replace(/....#$/, "0000#"));

    expect(parsed.crcValid).toBe(false);
    expect(decodeRecordsAfterCrcGate(parsed)).toEqual([]);
  });

  it("returns MISSING_START for frames without the EL start marker", () => {
    expect(parseFrame("EL0901007477#")).toEqual({
      error: true,
      reason: FRAME_PARSE_REASONS.MISSING_START,
      raw: "EL0901007477#",
    });
  });

  it("returns MISSING_END for truncated frames", () => {
    expect(parseFrame("*EL0901007477")).toEqual({
      error: true,
      reason: FRAME_PARSE_REASONS.MISSING_END,
      raw: "*EL0901007477",
    });
  });

  it("returns LENGTH_MISMATCH for an explicit length field that is too small", () => {
    expect(parseFrame("*EL070100E435#")).toEqual({
      error: true,
      reason: FRAME_PARSE_REASONS.LENGTH_MISMATCH,
      raw: "*EL070100E435#",
    });
  });

  it("returns LENGTH_MISMATCH for an explicit length field that is too large", () => {
    expect(parseFrame("*EL0B010035F5#")).toEqual({
      error: true,
      reason: FRAME_PARSE_REASONS.LENGTH_MISMATCH,
      raw: "*EL0B010035F5#",
    });
  });
});

function decodeRecordsAfterCrcGate(parsed) {
  if (parsed.error || !parsed.crcValid || !parsed.isUpload) {
    return [];
  }

  return parsed.recordPayload
    .match(new RegExp(`.{${ODU_RECORD_LENGTH}}`, "g"))
    .map((record, index) => decodeOduRecord(record, index));
}
