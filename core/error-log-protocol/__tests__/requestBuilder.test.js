import { describe, expect, it } from "vitest";

import { REQUEST_FRAMES } from "../fixtures/protocolFixtures.js";
import { parseFrame } from "../frameParser.js";
import { UNIT_ODU } from "../protocolConstants.js";
import { buildRequestFrame } from "../requestBuilder.js";

describe("buildRequestFrame", () => {
  it("matches the known page-zero ODU request fixture", () => {
    expect(buildRequestFrame(1, UNIT_ODU, 0)).toBe("*EL0901007477#");
  });

  it("places system ID after the frame length field", () => {
    expect(buildRequestFrame(9, UNIT_ODU, 0)).toBe("*EL090900B6F6#");
  });

  it("generates all ten ODU page requests byte-for-byte", () => {
    const generated = Array.from({ length: 10 }, (_, pageNumber) =>
      buildRequestFrame(1, UNIT_ODU, pageNumber),
    );

    expect(generated).toEqual(REQUEST_FRAMES);
  });

  it("generates request frames that parse cleanly", () => {
    for (let pageNumber = 0; pageNumber < 10; pageNumber += 1) {
      const parsed = parseFrame(buildRequestFrame(1, UNIT_ODU, pageNumber));

      expect(parsed.error).toBeUndefined();
      expect(parsed.crcValid).toBe(true);
      expect(parsed.isRequest).toBe(true);
      expect(parsed.systemId).toBe(1);
      expect(parsed.pageNumber).toBe(pageNumber);
    }
  });
});
