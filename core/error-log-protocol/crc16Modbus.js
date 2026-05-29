import { Buffer } from "node:buffer";

import {
  CRC_MODBUS_FINAL_XOR,
  CRC_MODBUS_INIT,
  CRC_MODBUS_REFLECTED_POLY,
} from "./protocolConstants.js";

export function crc16Modbus(data) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(String(data ?? ""), "ascii");
  let crc = CRC_MODBUS_INIT;

  for (const byte of bytes) {
    crc ^= byte;

    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x0001) === 0x0001) {
        crc = (crc >>> 1) ^ CRC_MODBUS_REFLECTED_POLY;
      } else {
        crc >>>= 1;
      }

      crc &= 0xFFFF;
    }
  }

  return (crc ^ CRC_MODBUS_FINAL_XOR) & 0xFFFF;
}
