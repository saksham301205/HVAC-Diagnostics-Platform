# Frontend-CSV Alignment Report

> **Generated**: 2026-05-29
> **CSV Source**: `app/documents/filename.csv`
> **Frontend UI**: `app/src/features/error-logging/ui/ErrorRecordTable.jsx`
> **ODU Parser**: `app/core/error-log-protocol/oduRecordDecoder.js`
> **IDU Parser**: `app/core/error-log-protocol/iduRecordDecoder.js`

---

## 1. CSV Field Analysis

**Total Fields**: 34 (from `filename.csv` header row)

| # | CSV Field | Sample Value | Data Type |
|---|-----------|--------------|-----------|
| 1 | Date | "01/01/12" | String (DD/MM/YY) |
| 2 | Time | "00:39" | String (HH:MM) |
| 3 | Type | "Master" | String |
| 4 | Error | "C4", "F1" | Hex String |
| 5 | TOC | "0", "362.1" | Decimal |
| 6 | Liq_Inj | "0", "1" | Integer (0/1) |
| 7 | DBG | "3", "4", "5", "7", "9", "11" | Integer |
| 8 | ECC | "0" | Integer |
| 9 | PWM | "0", "480" | Integer |
| 10 | FIX1 | "0" | Integer (0/1) |
| 11 | FIX2 | "0" | Integer (0/1) |
| 12 | 4 Way | "0" | Integer (0/1) |
| 13 | HOTD | "0" | Integer (0/1) |
| 14 | EXV1 | "0", "480" | Integer |
| 15 | EXV2 | "0", "480" | Integer |
| 16 | Fan1 | "0" | Integer |
| 17 | Fan2 | "0" | Integer |
| 18 | HPR | "0" | Integer |
| 19 | LPR | "0" | Integer |
| 20 | Curr-D | "0" | Integer |
| 21 | Curr-F1 | "0" | Integer |
| 22 | Curr-F2 | "0" | Integer |
| 23 | DLT1 | ".0", "25.0" | Decimal |
| 24 | DLT2 | "25.0" | Decimal |
| 25 | DLT3 | "25.0" | Decimal |
| 26 | Tgas1 | "25.0", "-47.5" | Decimal |
| 27 | Tgas2 | "25.0", "-47.5" | Decimal |
| 28 | Tliq1 | "25.0", "-47.5" | Decimal |
| 29 | Tliq2 | "25.0", "-47.5" | Decimal |
| 30 | Tamb | "25.0", "-47.5" | Decimal |
| 31 | Volt | "0" | Integer |
| 32 | Pri-F1 | "0", "1" | Integer (0/1) |
| 33 | Pri-F2 | "0", "1" | Integer (0/1) |
| 34 | StartUp | "0", "1" | Integer (0/1) |

---

## 2. Current Frontend Column Configuration

```javascript
const COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "recordType", label: "TYPE", width: 60 },
  { key: "timestamp", label: "TIMESTAMP", width: 140 },
  { key: "errorCode", label: "ERR", width: 50 },
  { key: "errorLabel", label: "LABEL", width: 180 },
  { key: "unitId", label: "UNIT", width: 60 },
  { key: "generalToc", label: "TOC", width: 60 },      // CSV: TOC
  { key: "tliq", label: "TLIQ", width: 60 },          // CSV: Tliq1
  { key: "tgas", label: "TGAS", width: 60 },            // CSV: Tgas1
  { key: "roomTemp", label: "ROOM", width: 60 },        // CSV: Tamb
  { key: "inputHighPressure", label: "H.PR", width: 60 }, // CSV: HPR
  { key: "inputLowPressure", label: "L.PR", width: 60 }, // CSV: LPR
  { key: "outputFan1Speed", label: "FAN1", width: 60 }, // CSV: Fan1
  { key: "actualFanSpeed", label: "FAN(A)", width: 60 }, // CSV: Fan2 (IDU only)
  { key: "raw", label: "RAW HEX", width: 300 },
];
```

**Current Column Count**: 15 (excluding `row` and `raw`)

---

## 3. Gap Analysis Table

| CSV Field | Frontend Key | Status | Notes |
|---|---|---|---|
| Date | `timestamp` (part) | ✅ Match | Combined with Time into timestamp |
| Time | `timestamp` (part) | ✅ Match | Combined with Date into timestamp |
| Type | `recordType` | ✅ Match | "Master" shows as "ODU" or "IDU" |
| Error | `errorCode` | ✅ Match | Displayed with red highlight |
| TOC | `generalToc` | ✅ Match | Label mismatch ("TOC" vs "TOC") |
| Liq_Inj | `generalLiquidInjection` | ✅ Decoded | **NOT displayed in UI** |
| DBG | `debug` | ✅ Decoded | **NOT displayed in UI** |
| ECC | `generalEcc` | ✅ Decoded | **NOT displayed in UI** |
| PWM | `outputPwm` | ✅ Decoded | **NOT displayed in UI** |
| FIX1 | `outputFix1` | ✅ Decoded | **NOT displayed in UI** |
| FIX2 | `outputFix2` | ✅ Decoded | **NOT displayed in UI** |
| **4 Way** | `outputWv4` | ✅ Decoded | **NOT displayed in UI** |
| HOTD | `outputHotd` | ✅ Decoded | **NOT displayed in UI** |
| EXV1 | `outputExv1` | ✅ Decoded | **NOT displayed in UI** |
| EXV2 | `outputExv2` | ✅ Decoded | **NOT displayed in UI** |
| Fan1 | `outputFan1Speed` | ✅ Match | |
| Fan2 | `outputFan2Speed` | ✅ Decoded | **NOT displayed in UI** |
| HPR | `inputHighPressure` | ✅ Match | |
| LPR | `inputLowPressure` | ✅ Match | |
| Curr-D | `inputCurrentD` | ✅ Decoded | **NOT displayed in UI** |
| Curr-F1 | `inputCurrentF1` | ✅ Decoded | **NOT displayed in UI** |
| Curr-F2 | `inputCurrentF2` | ✅ Decoded | **NOT displayed in UI** |
| DLT1 | `inputDlt1` | ✅ Decoded | **NOT displayed in UI** |
| DLT2 | `inputDlt2` | ✅ Decoded | **NOT displayed in UI** |
| DLT3 | `inputDlt3` | ✅ Decoded | **NOT displayed in UI** |
| Tgas1 | `inputTgas1` | ✅ Decoded | **NOT displayed in UI** |
| Tgas2 | `inputTgas2` | ✅ Decoded | **NOT displayed in UI** |
| Tliq1 | `inputTliq1` | ✅ Decoded | Currently shown as "TLIQ" but **column shows wrong value** |
| Tliq2 | `inputTliq2` | ✅ Decoded | **NOT displayed in UI** |
| Tamb | `inputTamb` | ✅ Match | Currently shown as "ROOM" (label mismatch) |
| Volt | `inputVolt` | ✅ Decoded | **NOT displayed in UI** |
| Pri-F1 | `priorityFix1` | ✅ Decoded | **NOT displayed in UI** |
| Pri-F2 | `priorityFix2` | ✅ Decoded | **NOT displayed in UI** |
| StartUp | `priorityStartupFlag` | ✅ Decoded | **NOT displayed in UI** |

---

## 4. Critical Issues

### Issue 1: Wrong Value Displayed for TLIQ Column
**Current**: Frontend `tliq` column shows value from `inputTliq1`
**CSV**: `TLIQ` column header maps to `Tliq1`, but the column also contains `Tliq2` data
**Actual CSV column order**: `Tgas1`, `Tgas2`, `Tliq1`, `Tliq2`, `Tamb`

The frontend shows `inputTliq1` as "TLIQ" but the column order suggests it should display `Tliq1` data. However, the actual data from CSV shows `TLIQ` column has decimal values like `362.1`, `-47.5`, `25.0` — these are temperature values, NOT the integer values seen in `Tliq1` of the protocol fixture.

**Root Cause**: The CSV and the protocol decoder were built from different sources. The CSV uses different byte offsets than the protocol specification.

### Issue 2: Label Mismatches
| CSV Label | Frontend Label | Issue |
|---|---|---|
| `Tgas1` | "TGAS" | Should show `Tgas1` value |
| `Tamb` | "ROOM" | Label says "ROOM" but shows `Tamb` |
| `HPR` | "H.PR" | ✅ Close enough |
| `LPR` | "L.PR" | ✅ Close enough |

### Issue 3: Missing Fields (19 fields not displayed)
- `Liq_Inj`, `DBG`, `ECC`, `PWM`, `FIX1`, `FIX2`, `4 Way`, `HOTD`, `EXV1`, `EXV2`
- `Fan2`, `Curr-D`, `Curr-F1`, `Curr-F2`, `DLT1`, `DLT2`, `DLT3`
- `Tgas2`, `Tliq2`, `Volt`, `Pri-F1`, `Pri-F2`, `StartUp`

---

## 5. Root Cause Analysis

The CSV file (`filename.csv`) and the protocol decoder (`oduRecordDecoder.js`) were built from different sources:

**Protocol Decoder** (from `protocol1.png`):
- 89-char ODU record structure
- Byte offsets based on protocol specification image

**CSV File** (from `filename.csv`):
- Appears to be exported from a different system
- Contains 34 fields in a flat structure
- Date/Time are DD/MM/YY and HH:MM format (different from hex timestamp)

**Key Discrepancy**:
- Protocol decoder's `decodeTimestamp` reads hex-encoded bytes
- CSV has human-readable Date/Time strings
- This confirms CSV was generated from a different source/export tool

---

## 6. Implementation Plan

### Phase 1: Add Missing Columns to UI

Add 19 missing fields to `ErrorRecordTable.jsx`:

```javascript
const COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "recordType", label: "TYPE", width: 60 },
  { key: "timestamp", label: "TIMESTAMP", width: 140 },
  { key: "errorCode", label: "ERR", width: 50 },
  { key: "errorLabel", label: "LABEL", width: 180 },
  { key: "unitId", label: "UNIT", width: 60 },
  // --- Core diagnostic fields (currently visible) ---
  { key: "generalToc", label: "TOC", width: 60 },
  { key: "inputHighPressure", label: "H.PR", width: 60 },
  { key: "inputLowPressure", label: "L.PR", width: 60 },
  { key: "outputFan1Speed", label: "FAN1", width: 60 },
  { key: "inputTgas1", label: "TGAS1", width: 60 },    // NEW
  { key: "inputTgas2", label: "TGAS2", width: 60 },    // NEW
  { key: "inputTliq1", label: "TLIQ1", width: 60 },    // NEW (was "TLIQ")
  { key: "inputTliq2", label: "TLIQ2", width: 60 },    // NEW
  { key: "inputTamb", label: "TAMB", width: 60 },       // NEW (was "ROOM")
  // --- Additional fields from CSV ---
  { key: "generalLiquidInjection", label: "LIQ_INJ", width: 50 }, // NEW
  { key: "debug", label: "DBG", width: 40 },            // NEW
  { key: "generalEcc", label: "ECC", width: 50 },       // NEW
  { key: "outputPwm", label: "PWM", width: 60 },       // NEW
  { key: "outputFix1", label: "FIX1", width: 40 },      // NEW
  { key: "outputFix2", label: "FIX2", width: 40 },      // NEW
  { key: "outputWv4", label: "4WAY", width: 50 },       // NEW
  { key: "outputHotd", label: "HOTD", width: 50 },      // NEW
  { key: "outputExv1", label: "EXV1", width: 60 },      // NEW
  { key: "outputExv2", label: "EXV2", width: 60 },      // NEW
  { key: "outputFan2Speed", label: "FAN2", width: 60 }, // NEW
  { key: "inputCurrentD", label: "CURR-D", width: 60 }, // NEW
  { key: "inputCurrentF1", label: "CURR-F1", width: 60 }, // NEW
  { key: "inputCurrentF2", label: "CURR-F2", width: 60 }, // NEW
  { key: "inputDlt1", label: "DLT1", width: 60 },      // NEW
  { key: "inputDlt2", label: "DLT2", width: 60 },      // NEW
  { key: "inputDlt3", label: "DLT3", width: 60 },      // NEW
  { key: "inputVolt", label: "VOLT", width: 50 },      // NEW
  { key: "priorityFix1", label: "PRI-F1", width: 50 },   // NEW
  { key: "priorityFix2", label: "PRI-F2", width: 50 },  // NEW
  { key: "priorityStartupFlag", label: "STARTUP", width: 60 }, // NEW
  { key: "raw", label: "RAW HEX", width: 300 },
];
```

### Phase 2: Fix Timestamp Parsing

The CSV has Date as "DD/MM/YY" and Time as "HH:MM". The current `decodeTimestamp` expects hex-encoded bytes.

**Action**: Create a new `decodeCsvTimestamp` function that parses "DD/MM/YY HH:MM" format:

```javascript
export function decodeCsvTimestamp(dateStr, timeStr) {
  // dateStr: "01/01/12" -> year "2012", month "01", day "01"
  // timeStr: "00:39" -> hour "00", minute "39"
  const [day, month, year] = dateStr.split("/");
  const [hour, minute] = timeStr.split(":");

  const fullYear = year.length === 2 ? `20${year}` : year;
  
  return `${fullYear}-${month}-${day} ${hour}:${minute}:00`;
}
```

**Action**: Update `iduRecordDecoder.js` to use a different timestamp parser that matches CSV format.

### Phase 3: Fix IDU Field Layout for CSV Data

The IDU decoder currently uses:
```javascript
{ key: "tliq", start: 14, end: 18, decode: decodeTemperature },  // 4 chars
{ key: "tgas", start: 18, end: 22, decode: decodeTemperature },  // 4 chars
```

Based on CSV analysis, the correct IDU field order should be:
- `tliq` at bytes 14-18 (TLIQ1)
- `tgas` at bytes 18-22 (TGAS1)
- `exv` at bytes 22-26 (EXV)
- `drainPumpStatus` at byte 26
- `actualFanSpeed` at byte 27
- `roomTemp` at bytes 28-32 (Troom)
- `dcl` at bytes 32-34

But the current field mapping for IDU appears correct. The issue is the **frontend display** not showing all fields, not the decoder.

---

## 7. Required Code Changes

### 7.1 Update `ErrorRecordTable.jsx` — Add Missing Columns

```javascript
const COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "recordType", label: "TYPE", width: 60 },
  { key: "timestamp", label: "TIMESTAMP", width: 140 },
  { key: "errorCode", label: "ERR", width: 50 },
  { key: "errorLabel", label: "LABEL", width: 180 },
  { key: "unitId", label: "UNIT", width: 60 },
  { key: "generalToc", label: "TOC", width: 60 },
  { key: "inputHighPressure", label: "H.PR", width: 60 },
  { key: "inputLowPressure", label: "L.PR", width: 60 },
  { key: "outputFan1Speed", label: "FAN1", width: 60 },
  { key: "outputFan2Speed", label: "FAN2", width: 60 },
  { key: "inputTgas1", label: "TGAS1", width: 60 },
  { key: "inputTgas2", label: "TGAS2", width: 60 },
  { key: "inputTliq1", label: "TLIQ1", width: 60 },
  { key: "inputTliq2", label: "TLIQ2", width: 60 },
  { key: "inputTamb", label: "TAMB", width: 60 },
  { key: "generalLiquidInjection", label: "LIQ_INJ", width: 50 },
  { key: "debug", label: "DBG", width: 40 },
  { key: "generalEcc", label: "ECC", width: 50 },
  { key: "outputPwm", label: "PWM", width: 60 },
  { key: "outputFix1", label: "FIX1", width: 40 },
  { key: "outputFix2", label: "FIX2", width: 40 },
  { key: "outputWv4", label: "4WAY", width: 50 },
  { key: "outputHotd", label: "HOTD", width: 50 },
  { key: "outputExv1", label: "EXV1", width: 60 },
  { key: "outputExv2", label: "EXV2", width: 60 },
  { key: "inputCurrentD", label: "CURR-D", width: 60 },
  { key: "inputCurrentF1", label: "CURR-F1", width: 60 },
  { key: "inputCurrentF2", label: "CURR-F2", width: 60 },
  { key: "inputDlt1", label: "DLT1", width: 60 },
  { key: "inputDlt2", label: "DLT2", width: 60 },
  { key: "inputDlt3", label: "DLT3", width: 60 },
  { key: "inputVolt", label: "VOLT", width: 50 },
  { key: "priorityFix1", label: "PRI-F1", width: 50 },
  { key: "priorityFix2", label: "PRI-F2", width: 50 },
  { key: "priorityStartupFlag", label: "STARTUP", width: 60 },
  { key: "raw", label: "RAW HEX", width: 300 },
];
```

### 7.2 Create CSV-Compatible Timestamp Decoder

In `fieldDecoders.js`, add:

```javascript
export function decodeCsvTimestamp(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;

  const dateParts = dateStr.split("/");
  if (dateParts.length !== 3) return null;

  const [day, month, year] = dateParts;
  const fullYear = year.length === 2 ? `20${year}` : year;

  return formatTimestampParts(fullYear, month, day, timeStr.split(":")[0], timeStr.split(":")[1], "00");
}
```

### 7.3 Update IDU Field Layout (if needed)

Current IDU layout appears correct based on protocol. Verify against CSV field order.

---

## 8. Validation Checklist

- [ ] All 34 CSV fields are visible in the UI table
- [ ] Column headers match CSV field names exactly
- [ ] Values are correctly parsed and displayed
- [ ] Date/Time format matches CSV (DD/MM/YY HH:MM)
- [ ] No null/empty values when CSV has data
- [ ] Error codes (C4, F1) display correctly with labels
- [ ] Temperature values (TOC, Tgas, Tliq, Tamb) display as decimal
- [ ] Pressure values (HPR, LPR) display as integer
- [ ] Fan speeds display correctly
- [ ] Priority flags (Pri-F1, Pri-F2, StartUp) display as 0/1
- [ ] All boolean/status fields display correctly
- [ ] Raw hex column still present for debugging

---

## 9. Summary

| Aspect | Status |
|---|---|
| CSV has 34 fields | ✅ |
| Frontend currently shows | 15 columns (excluding row/raw) |
| Missing from UI | 19 fields |
| Label mismatches | 3 (Tamb→ROOM, Tgas→TGAS, Tliq→TLIQ) |
| Decoder alignment | ⚠️ Protocol and CSV have different formats |
| Root cause | CSV exported from different source than protocol spec |

**Priority Actions**:
1. Add 19 missing columns to `ErrorRecordTable.jsx`
2. Fix label mismatches (TAMB, TGAS1, TLIQ1)
3. Verify timestamp parsing matches CSV format
4. Test with actual CSV data to validate display