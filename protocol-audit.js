import { decodeOduRecord } from "./core/error-log-protocol/oduRecordDecoder.js";
import { decodeIduRecord } from "./core/error-log-protocol/iduRecordDecoder.js";

// From the ODU ASCII log, the first response frame is:
// *EL384010000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C00021C400000400000000001E01E00000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C00271C400000B00000000001E01E00000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C002F1C400000B00000000001E01E00000000000000000000000#

const oduFrame = "*EL384010000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C00021C400000400000000001E01E00000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101000000000001C400000300000000000000000000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C00271C400000B00000000001E01E00000000000000000000000FA0FA+0FA+0FA+0FA+0FA+0FA000101001010C002F1C400000B00000000001E01E00000000000000000000000#";

console.log("=== ODU Frame Analysis ===");
console.log("Frame length:", oduFrame.length);
console.log("Length field (pos 3-6):", oduFrame.slice(3,6), "= decimal", parseInt(oduFrame.slice(3,6), 16));

// Frame structure: *EL + length(3) + systemId(1) + unitType(1) + body + CRC(4) + #
// Position 0-2: *EL
// Position 3-5: length
// Position 6: systemId
// Position 7: unitType
// Position 8+: body
const bodyStart = 8;
const bodyEnd = oduFrame.length - 5; // CRC(4) + #(1)
const body = oduFrame.slice(bodyStart, bodyEnd);
console.log("Body length:", body.length);

// ODU record length = 89
// 10 records = 890 chars. Body = 889... let's check
console.log("Expected body for 10 records:", 10 * 89);

const ODU_RECORD_LENGTH = 89;
console.log("\n=== Record 1 (pos 0-88) ===");
const r1 = body.slice(0, ODU_RECORD_LENGTH);
console.log("Raw:", r1);
console.log("Timestamp[0-10]:", r1.slice(0,10));
console.log("oduType[10]:", r1.slice(10,11));
console.log("errorCode[11-13]:", r1.slice(11,13));
console.log("generalToc[13-17]:", r1.slice(13,17), "hex->", parseInt(r1.slice(13,17), 16));
console.log("generalLiq[17-18]:", r1.slice(17,18));
console.log("debug[18-19]:", r1.slice(18,19), "hex->", parseInt(r1.slice(18,19), 16));
console.log("generalEcc[19-22]:", r1.slice(19,22), "hex->", parseInt(r1.slice(19,22), 16));
console.log("outputPwm[22-25]:", r1.slice(22,25), "hex->", parseInt(r1.slice(22,25), 16));
console.log("outputFix1[25-26]:", r1.slice(25,26));
console.log("outputExv1[29-32]:", r1.slice(29,32), "hex->", parseInt(r1.slice(29,32), 16));
console.log("outputExv2[32-35]:", r1.slice(32,35), "hex->", parseInt(r1.slice(32,35), 16));
console.log("outputFan1[35-38]:", r1.slice(35,38), "hex->", parseInt(r1.slice(35,38), 16));
console.log("outputFan2[38-41]:", r1.slice(38,41), "hex->", parseInt(r1.slice(38,41), 16));
console.log("inputTgas1[62-66]:", r1.slice(62,66));
console.log("inputTliq1[70-74]:", r1.slice(70,74));

const decoded = decodeOduRecord(r1, 0);
console.log("\n=== Decoder output ===");
console.log("timestamp:", decoded.timestamp);
console.log("errorCode:", decoded.errorCode);
console.log("unitId:", decoded.unitId, "(oduType:", decoded.oduType, ")");
console.log("generalToc:", decoded.generalToc, "(expected 0)");
console.log("debug:", decoded.debug, "(expected 4)");
console.log("generalEcc:", decoded.generalEcc, "(expected 0)");
console.log("outputPwm:", decoded.outputPwm, "(expected 480)");
console.log("outputExv1:", decoded.outputExv1, "(expected 480)");
console.log("outputExv2:", decoded.outputExv2, "(expected 480)");
console.log("outputFan1Speed:", decoded.outputFan1Speed, "(expected 0)");
console.log("outputFan2Speed:", decoded.outputFan2Speed, "(expected 0)");
console.log("inputHighPressure:", decoded.inputHighPressure, "(expected 0)");
console.log("inputLowPressure:", decoded.inputLowPressure, "(expected 0)");
console.log("inputDlt1:", decoded.inputDlt1, "(expected .0 = 0)");
console.log("inputDlt2:", decoded.inputDlt2, "(expected 25.0)");
console.log("inputTgas1:", decoded.inputTgas1, "(expected 25.0)");
console.log("inputTgas2:", decoded.inputTgas2, "(expected 25.0)");
console.log("inputTliq1:", decoded.inputTliq1, "(expected 25.0)");
console.log("inputTliq2:", decoded.inputTliq2, "(expected 25.0)");
console.log("inputTamb:", decoded.inputTamb, "(expected 25.0)");
console.log("inputVolt:", decoded.inputVolt, "(expected 0)");
console.log("priorityFix1:", decoded.priorityFix1, "(expected 1)");
console.log("priorityStartupFlag:", decoded.priorityStartupFlag, "(expected 1)");

// Compare with CSV row 4 (01/01/12 00:02): TOC=0, DBG=4, ECC=0, PWM=480, EXV1=480, EXV2=480, Fan1=0, DLT1=.0, DLT2=25.0, Tgas1=25.0, Tliq1=25.0, Tamb=25.0, Pri-F1=1, StartUp=1
console.log("\n=== CSV Row 4 expected values ===");
console.log("TOC=0, DBG=4, ECC=0, PWM=480, EXV1=480, EXV2=480");
console.log("DLT1=.0, DLT2=25.0, Tgas1=25.0, Tliq1=25.0, Tamb=25.0");
console.log("Pri-F1=1, Pri-F2=0, StartUp=1");