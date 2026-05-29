import { Buffer } from "node:buffer";

import { describe, expect, it } from "vitest";

import { crc16Modbus } from "../crc16Modbus.js";
import {
  ODU_UPLOAD_FRAME,
  ODU_UPLOAD_CRC,
  REQUEST_FRAMES,
} from "../fixtures/protocolFixtures.js";

describe("crc16Modbus", () => {
  it("matches the standard CRC-16/MODBUS check vector", () => {
    expect(crc16Modbus("123456789")).toBe(0x4B37);
  });

  it("matches the known request frame CRC", () => {
    expect(crc16Modbus(Buffer.from("*EL090100", "ascii"))).toBe(0x7477);
    expect(REQUEST_FRAMES[0]).toBe("*EL0901007477#");
  });

  it("matches the fixture upload frame CRC", () => {
    expect(crc16Modbus(ODU_UPLOAD_FRAME.slice(0, -5))).toBe(ODU_UPLOAD_CRC);
  });
});
