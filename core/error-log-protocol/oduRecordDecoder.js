import {
  decodeErrorCode,
  decodeNumber,
  decodeReserved,
  decodeStatusFlag,
  decodeTemperature,
  decodeTimestamp,
} from "./fieldDecoders.js";
import { ODU_RECORD_LENGTH } from "./protocolConstants.js";
import { resolveErrorCode } from "./errorCodes.js";

const ODU_FIELD_LAYOUT = [
  { key: "timestamp", start: 0, end: 10, decode: decodeTimestamp },
  { key: "oduType", start: 10, end: 11, decode: (val) => (val === "0" || val === "1" ? "Master" : val) },
  { key: "errorCode", start: 11, end: 13, decode: decodeErrorCode },
  { key: "generalToc", start: 13, end: 17, decode: decodeTemperature },
  { key: "generalLiquidInjection", start: 17, end: 18, decode: decodeStatusFlag },
  { key: "debug", start: 18, end: 19, decode: decodeStatusFlag },
  { key: "generalEcc", start: 19, end: 22, decode: decodeTemperature },
  { key: "outputPwm", start: 22, end: 25, decode: decodeNumber },
  { key: "outputFix1", start: 25, end: 26, decode: decodeStatusFlag },
  { key: "outputFix2", start: 26, end: 27, decode: decodeStatusFlag },
  { key: "outputWv4", start: 27, end: 28, decode: decodeStatusFlag },
  { key: "outputHotd", start: 28, end: 29, decode: decodeStatusFlag },
  { key: "outputExv1", start: 29, end: 32, decode: decodeNumber },
  { key: "outputExv2", start: 32, end: 35, decode: decodeNumber },
  { key: "outputFan1Speed", start: 35, end: 38, decode: decodeNumber },
  { key: "outputFan2Speed", start: 38, end: 41, decode: decodeNumber },
  { key: "inputHighPressure", start: 41, end: 44, decode: decodeNumber },
  { key: "inputLowPressure", start: 44, end: 47, decode: decodeNumber },
  { key: "inputCurrentD", start: 47, end: 49, decode: decodeNumber },
  { key: "inputCurrentF1", start: 49, end: 51, decode: decodeNumber },
  { key: "inputCurrentF2", start: 51, end: 53, decode: decodeNumber },
  { key: "inputDlt1", start: 53, end: 56, decode: decodeTemperature },
  { key: "inputDlt2", start: 56, end: 59, decode: decodeTemperature },
  { key: "inputDlt3", start: 59, end: 62, decode: decodeTemperature },
  { key: "inputTgas1", start: 62, end: 66, decode: decodeTemperature },
  { key: "inputTgas2", start: 66, end: 70, decode: decodeTemperature },
  { key: "inputTliq1", start: 70, end: 74, decode: decodeTemperature },
  { key: "inputTliq2", start: 74, end: 78, decode: decodeTemperature },
  { key: "inputTamb", start: 78, end: 82, decode: decodeTemperature },
  { key: "inputVolt", start: 82, end: 85, decode: decodeNumber },
  { key: "priorityFix1", start: 85, end: 86, decode: decodeStatusFlag },
  { key: "priorityFix2", start: 86, end: 87, decode: decodeStatusFlag },
  { key: "priorityStartupFlag", start: 87, end: 88, decode: decodeStatusFlag },
  { key: "reserved", start: 88, end: ODU_RECORD_LENGTH, decode: decodeReserved },
];

export function decodeOduRecord(recordStr, index = 0) {
  const raw = String(recordStr ?? "");
  const decoded = decodeFields(raw, ODU_FIELD_LAYOUT);

  const errorDetails = resolveErrorCode(decoded.values.errorCode);

  return {
    index,
    raw,
    recordType: "ODU",
    lengthValid: raw.length === ODU_RECORD_LENGTH,
    expectedLength: ODU_RECORD_LENGTH,
    ...decoded.values,
    unitId: decoded.values.oduType,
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