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

export const IDU_FIRST_RECORD = "240524103115F1030009870024001E01040";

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
  unitId: "1",
  oduType: "1",
  generalToc: 4_070,
  generalLiquidInjection: null,
  debug: "1",
  generalEcc: 234,
  outputPwm: 20,
  outputFan1Speed: 800,
  outputFan2Speed: 220,
  inputHighPressure: 300,
  inputLowPressure: 4,
  inputCurrentD: 60,
  inputCurrentF1: 62,
  inputCurrentF2: 80,
  inputDlt1: 15,
};

export const IDU_FIRST_RECORD_DECODED = {
  timestamp: "2024-05-24 10:31:00",
  errorCode: "F1",
  unitId: "15",
  iduNo: "15",
  tliq: 300,
  tgas: 987,
  exv: 24,
  drainPumpStatus: null,
  actualFanSpeed: null,
  roomTemp: 7_681,
  dcl: 4,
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
