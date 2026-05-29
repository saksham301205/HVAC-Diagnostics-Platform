import { describe, expect, it } from "vitest";

import {
  ODU_FIRST_RECORD,
  ODU_FIRST_RECORD_DECODED,
  ZERO_ODU_RECORD,
} from "../fixtures/protocolFixtures.js";
import { decodeOduRecord } from "../oduRecordDecoder.js";
import { ODU_RECORD_LENGTH } from "../protocolConstants.js";

describe("decodeOduRecord", () => {
  it("decodes the first ODU fixture record", () => {
    const record = decodeOduRecord(ODU_FIRST_RECORD, 0);

    expect(record).toMatchObject({
      index: 0,
      raw: ODU_FIRST_RECORD,
      recordType: "ODU",
      lengthValid: true,
      expectedLength: ODU_RECORD_LENGTH,
      ...ODU_FIRST_RECORD_DECODED,
    });
  });

  it("returns null values for an all-zero record", () => {
    const record = decodeOduRecord(ZERO_ODU_RECORD, 1);

    expect(record.lengthValid).toBe(true);
    expect(record.timestamp).toBeNull();
    expect(record.errorCode).toBeNull();
    expect(record.unitId).toBeNull();
    expect(record.generalToc).toBeNull();
    expect(record.reserved).toBeNull();
  });

  it("handles wrong-length input without throwing", () => {
    expect(() => decodeOduRecord("1234", 2)).not.toThrow();

    const record = decodeOduRecord("1234", 2);
    expect(record).toMatchObject({
      index: 2,
      raw: "1234",
      lengthValid: false,
      expectedLength: ODU_RECORD_LENGTH,
    });
  });
});
