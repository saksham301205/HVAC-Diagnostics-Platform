import { crc16Modbus } from "./crc16Modbus.js";
import {
  CRC_HEX_LENGTH,
  FRAME_CMD,
  FRAME_END,
  FRAME_HEADER_BODY_LENGTH,
  FRAME_PARSE_REASONS,
  FRAME_START,
  IDU_RECORD_LENGTH,
  ODU_RECORD_LENGTH,
  REQUEST_FRAME_LENGTH_HEX_WIDTH,
  RESPONSE_FRAME_LENGTH_HEX_WIDTH,
  UNIT_IDU,
  UNIT_ODU,
  WIRE_UNIT_IDU_REQUEST,
  WIRE_UNIT_ODU_REQUEST,
} from "./protocolConstants.js";

const HEX_PATTERN = /^[0-9A-F]+$/i;

export function parseFrame(frameStr) {
  const raw = String(frameStr ?? "");
  const prefix = `${FRAME_START}${FRAME_CMD}`;

  if (!raw.startsWith(prefix)) {
    return frameParseError(FRAME_PARSE_REASONS.MISSING_START, raw);
  }

  if (!raw.endsWith(FRAME_END)) {
    return frameParseError(FRAME_PARSE_REASONS.MISSING_END, raw);
  }

  const frameWithoutCrc = raw.slice(0, -(CRC_HEX_LENGTH + FRAME_END.length));
  const frameContent = raw.slice(prefix.length, -FRAME_END.length);

  if (frameContent.length <= CRC_HEX_LENGTH) {
    return frameParseError(FRAME_PARSE_REASONS.UNKNOWN_FORMAT, raw);
  }

  const crcDeclared = frameContent.slice(-CRC_HEX_LENGTH).toUpperCase();
  const payload = frameContent.slice(0, -CRC_HEX_LENGTH);

  if (!isHex(crcDeclared)) {
    return frameParseError(FRAME_PARSE_REASONS.UNKNOWN_FORMAT, raw);
  }

  const resolvedPayload = resolvePayload(payload, frameWithoutCrc.length);

  if (resolvedPayload.error) {
    return frameParseError(FRAME_PARSE_REASONS.LENGTH_MISMATCH, raw);
  }

  const { body, declaredLength, lengthWidth, lengthDelta } = resolvedPayload;

  if (body.length < FRAME_HEADER_BODY_LENGTH) {
    return frameParseError(FRAME_PARSE_REASONS.LENGTH_MISMATCH, raw);
  }

  const systemIdText = body.slice(0, 2);
  const wireUnitType = body.slice(2, 3);
  const pageNumberText = body.slice(3, 4);

  if (!isHex(systemIdText) || !isKnownWireUnitType(wireUnitType) || !/^[0-9]$/.test(pageNumberText)) {
    return frameParseError(FRAME_PARSE_REASONS.UNKNOWN_FORMAT, raw);
  }

  const systemId = Number.parseInt(systemIdText, 16);
  const pageNumber = Number.parseInt(pageNumberText, 10);
  const unitType = decodeWireUnitType(wireUnitType);
  const recordPayload = body.slice(FRAME_HEADER_BODY_LENGTH);
  const recordLength = recordLengthForUnit(unitType);
  const hasRecordPayload = recordPayload.length > 0;
  const recordCount = hasRecordPayload && recordLength
    ? recordPayload.length / recordLength
    : 0;

  if (hasRecordPayload && recordLength && !Number.isInteger(recordCount)) {
    return frameParseError(FRAME_PARSE_REASONS.LENGTH_MISMATCH, raw);
  }

  const crcComputed = crc16Modbus(frameWithoutCrc);
  const crcValid = crcDeclared === formatCrc(crcComputed);
  const isRequest = !hasRecordPayload;
  const isUpload = hasRecordPayload && recordLength !== null && Number.isInteger(recordCount);

  return {
    raw,
    cmd: FRAME_CMD,
    systemId,
    unitType,
    wireUnitType,
    pageNumber,
    isRequest,
    isUpload,
    frameLength: declaredLength,
    bodyLength: body.length,
    declaredLength,
    lengthWidth,
    lengthValid: lengthDelta === 0,
    lengthDelta,
    crcDeclared,
    crcComputed,
    crcValid,
    body,
    recordPayload,
    recordCount,
  };
}

export function frameParseError(reason, raw) {
  return {
    error: true,
    reason,
    raw,
  };
}

export function formatCrc(value) {
  return (value & 0xFFFF).toString(16).toUpperCase().padStart(CRC_HEX_LENGTH, "0");
}

export function decodeWireUnitType(wireUnitType) {
  if (wireUnitType === WIRE_UNIT_ODU_REQUEST) {
    return UNIT_ODU;
  }

  if (wireUnitType === WIRE_UNIT_IDU_REQUEST) {
    return UNIT_IDU;
  }

  return wireUnitType;
}

function recordLengthForUnit(unitType) {
  if (unitType === UNIT_ODU) {
    return ODU_RECORD_LENGTH;
  }

  if (unitType === UNIT_IDU) {
    return IDU_RECORD_LENGTH;
  }

  return null;
}

function resolvePayload(payload, frameLengthBeforeCrc) {
  const lengthWidths = [
    REQUEST_FRAME_LENGTH_HEX_WIDTH,
    RESPONSE_FRAME_LENGTH_HEX_WIDTH,
    RESPONSE_FRAME_LENGTH_HEX_WIDTH + 1,
  ];

  for (const width of lengthWidths) {
    if (payload.length < width + FRAME_HEADER_BODY_LENGTH) {
      continue;
    }

    const declaredLengthText = payload.slice(0, width);

    if (!isHex(declaredLengthText)) {
      continue;
    }

    const declaredLength = Number.parseInt(declaredLengthText, 16);
    const lengthDelta = frameLengthBeforeCrc - declaredLength;

    if (lengthDelta === 0 || lengthDelta === 1) {
      return {
        body: payload.slice(width),
        declaredLength,
        lengthWidth: width,
        lengthDelta,
      };
    }
  }

  return { error: true };
}

function isKnownWireUnitType(wireUnitType) {
  return wireUnitType === WIRE_UNIT_ODU_REQUEST || wireUnitType === WIRE_UNIT_IDU_REQUEST;
}

function isHex(value) {
  return value.length > 0 && HEX_PATTERN.test(value);
}
