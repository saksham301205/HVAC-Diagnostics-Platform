export const FRAME_START = "*";
export const FRAME_START_BYTE = 0x2A;
export const FRAME_CMD = "EL";
export const FRAME_END = "#";
export const FRAME_END_BYTE = 0x23;

export const UNIT_ODU = 0x09;
export const UNIT_IDU = 0x01;

export const WIRE_UNIT_ODU_REQUEST = "0";
export const WIRE_UNIT_IDU_REQUEST = "1";

export const BYTE_HEX_LENGTH = 2;
export const REQUEST_FRAME_LENGTH_HEX_WIDTH = 2;
export const RESPONSE_FRAME_LENGTH_HEX_WIDTH = 3;
export const REQUEST_BODY_LENGTH = 4;
export const FRAME_HEADER_BODY_LENGTH = 4;
export const CRC_HEX_LENGTH = 4;
export const MAX_SYSTEM_ID = 0x3C;

export const ODU_RECORD_LENGTH = 89;
export const IDU_RECORD_LENGTH = 35;
export const RECORDS_PER_FRAME = 10;

export const CRC_MODBUS_POLY = 0x8005;
export const CRC_MODBUS_REFLECTED_POLY = 0xA001;
export const CRC_MODBUS_INIT = 0xFFFF;
export const CRC_MODBUS_FINAL_XOR = 0x0000;

export const FRAME_PARSE_REASONS = {
  MISSING_START: "MISSING_START",
  MISSING_END: "MISSING_END",
  LENGTH_MISMATCH: "LENGTH_MISMATCH",
  CRC_FAIL: "CRC_FAIL",
  UNKNOWN_FORMAT: "UNKNOWN_FORMAT",
};
