import { crc16Modbus } from "./crc16Modbus.js";
import { formatCrc } from "./frameParser.js";
import {
  FRAME_CMD,
  FRAME_END,
  FRAME_START,
  MAX_SYSTEM_ID,
  REQUEST_FRAME_LENGTH_HEX_WIDTH,
  UNIT_IDU,
  UNIT_ODU,
  WIRE_UNIT_IDU_REQUEST,
  WIRE_UNIT_ODU_REQUEST,
} from "./protocolConstants.js";

export function buildRequestFrame(systemId, unitType, pageNumber) {
  const body = [
    formatSystemId(systemId),
    encodeWireUnitType(unitType),
    formatPageNumber(pageNumber),
  ].join("");
  const frameLength = FRAME_START.length + FRAME_CMD.length + REQUEST_FRAME_LENGTH_HEX_WIDTH + body.length;
  const frameWithoutCrc = `${FRAME_START}${FRAME_CMD}${formatFrameLength(
    frameLength,
    REQUEST_FRAME_LENGTH_HEX_WIDTH,
  )}${body}`;
  const crcHex = formatCrc(crc16Modbus(frameWithoutCrc));

  return `${frameWithoutCrc}${crcHex}${FRAME_END}`;
}

export function encodeWireUnitType(unitType) {
  if (unitType === UNIT_ODU) {
    return WIRE_UNIT_ODU_REQUEST;
  }

  if (unitType === UNIT_IDU) {
    return WIRE_UNIT_IDU_REQUEST;
  }

  return unitType;
}

function formatSystemId(value) {
  const number = Number(value);

  if (!Number.isInteger(number) || number < 1 || number > MAX_SYSTEM_ID) {
    throw new RangeError(`systemId must be an integer between 1 and ${MAX_SYSTEM_ID}.`);
  }

  return number.toString(16).toUpperCase().padStart(2, "0");
}

function formatPageNumber(value) {
  const number = Number(value);

  if (!Number.isInteger(number) || number < 0 || number > 9) {
    throw new RangeError("pageNumber must be an integer between 0 and 9.");
  }

  return String(number);
}

function formatFrameLength(value, width) {
  return value.toString(16).toUpperCase().padStart(width, "0");
}
