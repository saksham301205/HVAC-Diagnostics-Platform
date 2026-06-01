import {
  decodeErrorCode,
  decodeNumber,
  decodeReserved,
  decodeStatusFlag,
  decodeTemperature,
  decodeTimestamp,
  decodeUnitId,
} from "./fieldDecoders.js";
import { IDU_RECORD_LENGTH } from "./protocolConstants.js";
import { resolveErrorCode } from "./errorCodes.js";

const IDU_FIELD_LAYOUT = [
  { key: "timestamp", start: 0, end: 10, decode: decodeTimestamp },
  { key: "iduNo", start: 10, end: 12, decode: decodeUnitId },
  { key: "errorCode", start: 12, end: 14, decode: decodeErrorCode },
  { key: "inputTliq1", start: 14, end: 18, decode: decodeTemperature },
  { key: "inputTgas1", start: 18, end: 22, decode: decodeTemperature },
  { key: "exv", start: 22, end: 26, decode: decodeNumber },
  { key: "drainPumpStatus", start: 26, end: 27, decode: decodeStatusFlag },
  { key: "actualFanSpeed", start: 27, end: 28, decode: decodeNumber },
  { key: "inputTamb", start: 28, end: 32, decode: decodeTemperature },
  { key: "dcl", start: 32, end: 34, decode: decodeTemperature },
  { key: "reserved", start: 34, end: IDU_RECORD_LENGTH, decode: decodeReserved },
];

export function decodeIduRecord(recordStr, index = 0) {
  const raw = String(recordStr ?? "");
  const decoded = decodeFields(raw, IDU_FIELD_LAYOUT);

  const errorDetails = resolveErrorCode(decoded.values.errorCode);

  return {
    index,
    raw,
    recordType: "IDU",
    lengthValid: raw.length === IDU_RECORD_LENGTH,
    expectedLength: IDU_RECORD_LENGTH,
    ...decoded.values,
    unitId: decoded.values.iduNo,
    errorLabel: errorDetails.label,
    errorSeverity: errorDetails.severity,
    fields: decoded.values,
    rawFields: decoded.rawFields,
  };
}

function decodeFields(raw, layout) {
  const values = {};
  const rawFields = {};

  for (const field of layout) {
    const chars = raw.slice(field.start, field.end);
    const value = field.decode(chars);

    values[field.key] = value;
    rawFields[field.key] = {
      start: field.start,
      end: field.end,
      raw: chars,
      value,
    };
  }

  return { values, rawFields };
}