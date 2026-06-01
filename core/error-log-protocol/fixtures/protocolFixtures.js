import { crc16Modbus } from "../crc16Modbus.js";
import {
  CRC_HEX_LENGTH,
  FRAME_CMD,
  FRAME_END,
  FRAME_START,
  IDU_RECORD_LENGTH,
  ODU_RECORD_LENGTH,
  RECORDS_PER_FRAME,
  REQUEST_FRAME_LENGTH_HEX_WIDTH,
  RESPONSE_FRAME_LENGTH_HEX_WIDTH,
} from "../protocolConstants.js";

export const REQUEST_FRAMES = Array.from({ length: 10 }, (_, pageNumber) =>
  buildFixtureFrame(`010${pageNumber}`, REQUEST_FRAME_LENGTH_HEX_WIDTH),
);

export const ODU_FIRST_RECORD =
  "240524103015C40700123402003C002900580022012C004603E80015000000000000000000000000000000000";

export const IDU_FIRST_RECORD = "24052410311500F1030009870024001E010";

export const ZERO_ODU_RECORD = "0".repeat(ODU_RECORD_LENGTH);
export const ZERO_IDU_RECORD = "0".repeat(IDU_RECORD_LENGTH);

export const ODU_UPLOAD_BODY = `0100${ODU_FIRST_RECORD}${ZERO_ODU_RECORD.repeat(RECORDS_PER_FRAME - 1)}`;
export const IDU_UPLOAD_BODY = `0110${IDU_FIRST_RECORD}${ZERO_IDU_RECORD.repeat(RECORDS_PER_FRAME - 1)}`;

export const ODU_UPLOAD_FRAME = buildFixtureFrame(ODU_UPLOAD_BODY, RESPONSE_FRAME_LENGTH_HEX_WIDTH);
export const IDU_UPLOAD_FRAME = buildFixtureFrame(IDU_UPLOAD_BODY, RESPONSE_FRAME_LENGTH_HEX_WIDTH);

export const ODU_UPLOAD_CRC = crc16Modbus(ODU_UPLOAD_FRAME.slice(0, -(CRC_HEX_LENGTH + FRAME_END.length)));
export const IDU_UPLOAD_CRC = crc16Modbus(IDU_UPLOAD_FRAME.slice(0, -(CRC_HEX_LENGTH + FRAME_END.length)));

export const ODU_FIRST_RECORD_DECODED = {
  timestamp: "2024-05-24 10:30:00",
  errorCode: "5C",
  unitId: "Master",
  oduType: "Master",
  generalToc: 1649.6,
  generalLiquidInjection: 0,
  debug: "1",
  generalEcc: 56.4,
  outputPwm: 32,
  outputFan1Speed: 2048,
  outputFan2Speed: 544,
  inputHighPressure: 300,
  inputLowPressure: 4,
  inputCurrentD: 96,
  inputCurrentF1: 62,
  inputCurrentF2: 128,
  inputDlt1: 2.1,
};

export const IDU_FIRST_RECORD_DECODED = {
  timestamp: "2024-05-24 10:31:00",
  errorCode: 0,
  unitId: "15",
  iduNo: "15",
  inputTliq1: 6169.9,
  inputTgas1: 0.9,
  exv: 34560,
  drainPumpStatus: "2",
  actualFanSpeed: 4,
  inputTamb: 3,
  dcl: 0.1,
};

function buildFixtureFrame(body, lengthWidth) {
  const frameLength = FRAME_START.length + FRAME_CMD.length + lengthWidth + body.length;
  const lengthText = frameLength.toString(16).toUpperCase().padStart(lengthWidth, "0");
  const frameWithoutCrc = `${FRAME_START}${FRAME_CMD}${lengthText}${body}`;

  return `${frameWithoutCrc}${formatCrc(crc16Modbus(frameWithoutCrc))}${FRAME_END}`;
}

function formatCrc(value) {
  return (value & 0xFFFF).toString(16).toUpperCase().padStart(CRC_HEX_LENGTH, "0");
}