import { describe, expect, it } from "vitest";

import {
  IDU_FIRST_RECORD,
  IDU_FIRST_RECORD_DECODED,
  ZERO_IDU_RECORD,
} from "../fixtures/protocolFixtures.js";
import { decodeIduRecord } from "../iduRecordDecoder.js";
import { IDU_RECORD_LENGTH } from "../protocolConstants.js";

describe("decodeIduRecord", () => {
  it("decodes the first IDU fixture record", () => {
    const record = decodeIduRecord(IDU_FIRST_RECORD, 0);

    expect(record).toMatchObject({
      index: 0,
      raw: IDU_FIRST_RECORD,
      recordType: "IDU",
      lengthValid: true,
      expectedLength: IDU_RECORD_LENGTH,
      ...IDU_FIRST_RECORD_DECODED,
    });
  });

  it("returns null values for an all-zero record", () => {
    const record = decodeIduRecord(ZERO_IDU_RECORD, 1);

    expect(record.lengthValid).toBe(true);
    expect(record.timestamp).toBeNull();
    expect(record.errorCode).toBeNull();
    expect(record.unitId).toBeNull();
    expect(record.tliq).toBeNull();
    expect(record.reserved).toBeNull();
  });

  it("handles wrong-length input without throwing", () => {
    expect(() => decodeIduRecord("1234", 2)).not.toThrow();

    const record = decodeIduRecord("1234", 2);
    expect(record).toMatchObject({
      index: 2,
      raw: "1234",
      lengthValid: false,
      expectedLength: IDU_RECORD_LENGTH,
    });
  });
});
