# VRF/DVRF Desktop Diagnostic Software — Execution Plan

> **Rule**: Complete each phase fully. Validate every acceptance criterion. Only then start the next phase.
> No phase skipping. No partial implementations carried forward.

---

## Current Reality Snapshot

**What exists and works:**
- Electron + React + Vite app shell boots and lints cleanly
- `SerialManager` lists ports, connects, disconnects, sends HEX, receives bytes
- Preload bridge (`window.vrfSerial`) exposes a narrow IPC API
- `useSerialConnection` + `useSerialWorkbench` drive a manual serial UI
- In-memory log list, plain-text browser download of logs
- `frame-codec.js` — generic HEX/buffer codec, inter-byte-timeout frame mode active

**What does NOT exist yet:**
- VRF/DVRF `*EL...#` protocol parser
- CRC-16/MODBUS
- Request frame builder
- ODU/IDU record decoders
- Error code dictionary
- Diagnostic session orchestration
- Persistent/file logging
- Excel export
- Unit tests
- Packaging

**Critical mismatch to fix in Phase 2:**
The serial workbench UI default frame is `AA 01 00 00 55` (generic HEX).
The real protocol uses ASCII like `*EL0901007477#`.
The frame scanner uses inter-byte-timeout, not `*EL...#` delimiter detection.

---

## Phase 0 — Project Hygiene

**Goal:** Clean slate before writing any new logic. No features. No refactors.

### Scope

- [ ] Delete `.DS_Store` files from `app/src/` and any other tracked locations
- [ ] Delete `app/src/App.css` (confirm it is imported nowhere, then remove)
- [ ] Delete unused starter assets: `app/src/assets/react.svg`, `app/public/vite.svg`
- [ ] Confirm `App.jsx` imports only `AppShell` — nothing else
- [ ] Update `app/README.md` with one paragraph describing the two-layer architecture (Electron owns hardware, React owns UI)
- [ ] Add `.gitignore` entry for `.DS_Store` if missing
- [ ] Run `npm run lint` — must pass with zero errors
- [ ] Run `npm run build` — must produce a clean dist

### Do NOT do in this phase

- No new files
- No refactors
- No new dependencies
- No UI changes

### Exit Criteria

```
npm run lint   → zero errors
npm run build  → success
Manual smoke test in Electron:
  - App opens
  - COM port list loads (or shows "no ports")
  - Connect/disconnect works if a port is available
  - Manual HEX send/receive works
```

---

## Phase 1 — Protocol Core (Pure JavaScript, No Electron, No React)

**Goal:** Build the complete VRF/DVRF `*EL` error logging protocol engine as pure, dependency-free JavaScript. This is the highest-risk component. Get it right before touching anything else.

### New directory

```
app/core/error-log-protocol/
```

This directory has **zero imports from Electron or React**. It is pure Node-compatible JavaScript.

### Files to create — in this exact order

#### 1. `protocolConstants.js`

Define all protocol magic values. No logic, only constants.

```js
// Frame markers
FRAME_START = '*'          // 0x2A
FRAME_CMD   = 'EL'
FRAME_END   = '#'          // 0x23

// Unit types
UNIT_ODU = 0x09
UNIT_IDU = 0x01  // confirm against fixture

// Record sizes (chars)
ODU_RECORD_LENGTH = 89
IDU_RECORD_LENGTH = 35

// Records per upload frame
RECORDS_PER_FRAME = 10

// CRC
CRC_MODBUS_POLY = 0x8005
CRC_MODBUS_INIT = 0xFFFF
```

**Exit criteria:** File exists, exports all constants, no logic.

---

#### 2. `crc16Modbus.js`

Pure function. Input: `string` or `Buffer`. Output: `number` (16-bit CRC).

```js
// Signature
export function crc16Modbus(data: string | Buffer): number
```

Implement CRC-16/MODBUS algorithm:
- Polynomial: `0x8005`
- Initial value: `0xFFFF`
- Input reflected: yes
- Output reflected: yes
- Final XOR: `0x0000`

**Exit criteria:**
- `crc16Modbus('123456789')` returns `0x4B37`
- `crc16Modbus(Buffer.from('*EL090100', 'ascii'))` returns a known value (record from fixture)

---

#### 3. `frameScanner.js`

Stateful stream scanner. Consumes raw bytes, emits complete `*EL...#` frame strings.

```js
// Class
export class FrameScanner {
  push(chunk: Buffer | string): string[]   // returns zero or more complete frame strings
  reset(): void
}
```

Rules:
- Scans byte-by-byte for `*EL`
- Once `*` found, reads until `#`
- Returns complete frame string from `*` to `#` inclusive
- Discards noise before `*EL`
- Handles frame split across multiple chunks
- Handles multiple frames in one chunk
- Internal buffer grows only during an active frame; resets after `#`

**Exit criteria:**
- Full frame in one chunk → 1 frame returned
- Frame split across 3 chunks → 1 frame returned on last chunk
- Two frames in one chunk → 2 frames returned
- Noise bytes before `*EL` → discarded, frame still returned correctly
- Incomplete frame pending → `[]` returned, state held

---

#### 4. `frameParser.js`

Parses a complete frame string. Returns a structured object or an error descriptor.

```js
// Signature
export function parseFrame(frameStr: string): ParsedFrame | FrameParseError

// ParsedFrame shape
{
  raw: string,           // original frame string
  cmd: 'EL',
  systemId: number,
  unitType: number,      // 0x09 ODU | 0x01 IDU
  pageNumber: number,
  isRequest: boolean,
  isUpload: boolean,
  bodyLength: number,    // declared length field value
  crcDeclared: string,   // 4-char hex from frame
  crcComputed: number,   // result of crc16Modbus on body
  crcValid: boolean,
  body: string,          // body substring (between *EL and CRC+#)
}

// FrameParseError shape
{
  error: true,
  reason: string,        // 'MISSING_START' | 'MISSING_END' | 'LENGTH_MISMATCH' | 'CRC_FAIL' | 'UNKNOWN_FORMAT'
  raw: string,
}
```

Rules:
- Frame must start with `*EL` and end with `#`
- Extract length field (first 4 chars after `EL`)
- Validate body length matches declared length
- Extract last 4 chars before `#` as CRC
- Compute CRC over body (everything after `*EL{length}` up to CRC field)
- `crcValid = false` → still return object, never throw, but mark invalid
- A frame with `crcValid = false` must NOT be decoded into records

**Exit criteria:**
- Valid request frame → `isRequest: true`, `crcValid: true`
- Valid upload frame → `isUpload: true`, `crcValid: true`
- Frame with flipped bit → `crcValid: false`
- Truncated frame → `FrameParseError` with `MISSING_END`
- Wrong length field → `FrameParseError` with `LENGTH_MISMATCH`

---

#### 5. `requestBuilder.js`

Builds outgoing request frame strings for ODU/IDU pages.

```js
// Signature
export function buildRequestFrame(systemId: number, unitType: number, pageNumber: number): string
// Returns a complete frame string like '*EL0901007477#'
```

Rules:
- Construct body string from `systemId`, `unitType`, `pageNumber`
- Compute body length, format as 4-char hex
- Compute CRC over body
- Assemble `*EL{length}{body}{crcHex}#`

**Exit criteria:**
- `buildRequestFrame(9, 0x09, 0)` produces `*EL0901007477#` (or exact value from fixture)
- Re-parsing the output with `parseFrame` gives `crcValid: true`
- All 10 page requests (0–9) for ODU parse cleanly

---

#### 6. `fieldDecoders.js`

Pure field extraction functions. No protocol framing. Operates on record substrings.

```js
// Example exports
export function decodeTimestamp(chars: string): string
export function decodeErrorCode(chars: string): string
export function decodeUnitId(chars: string): string
export function decodeRunHours(chars: string): number
// ... one function per distinct field type
```

Rules:
- Each function receives a known substring slice
- Returns a decoded value or `null` if blank/unknown
- No side effects
- No parsing of full frames — only field-level slices

**Exit criteria:**
- Each decoder tested with a known input/output pair from the fixture file

---

#### 7. `oduRecordDecoder.js`

Decodes one ODU record (89-char substring) into a structured JS object.

```js
// Signature
export function decodeOduRecord(recordStr: string, index: number): OduRecord

// OduRecord shape (fields filled from fixture analysis)
{
  index: number,
  raw: string,
  timestamp: string,
  errorCode: string,
  unitId: string,
  runHours: number,
  // ... remaining fields from protocol spec
}
```

Rules:
- Input is exactly 89 chars
- Uses `fieldDecoders.js` for each field
- Unknown/blank values → `null`, never throw
- `raw` field always preserved

**Exit criteria:**
- Decodes first ODU record from fixture → all fields populated
- Empty/all-zero record → returns object with nulls, not an error

---

#### 8. `iduRecordDecoder.js`

Same pattern as `oduRecordDecoder.js`, for IDU records (35 chars).

**Exit criteria:**
- Same as ODU decoder exit criteria applied to IDU records

---

### Phase 1 Exit Criteria (all must pass before Phase 2 starts)

```
Given the real DVRF TXT fixture file:

frameScanner produces exactly N complete frames
parseFrame validates all frames with crcValid: true
requestBuilder(9, ODU, 0) output matches the fixture request frame
oduRecordDecoder produces 10 structured records per upload frame
iduRecordDecoder produces 10 structured records per upload frame
```

No Electron. No React. Run with `node` directly.

---

## Phase 2 — Protocol Tests

**Goal:** Lock Phase 1 against regressions. No new features until tests exist.

### Setup

- Add `vitest` as a dev dependency (works with ESM, no config overhead)
- Add a `test` script to `package.json`: `"test": "vitest run"`
- Create `app/core/error-log-protocol/__tests__/` directory
- Place fixture frames in `app/core/error-log-protocol/fixtures/`

### Test files to create

#### `crc16Modbus.test.js`
- Known CRC vector: `crc16Modbus('123456789')` → `0x4B37`
- Known frame CRC from fixture

#### `frameScanner.test.js`
- Full frame in one chunk
- Frame split across 2 chunks
- Frame split across 5 single-byte chunks
- Two frames concatenated in one chunk
- Noise before `*EL`
- Incomplete frame held across calls
- `reset()` discards pending state
- Non-EL `*` command (e.g., `*XX...#`) discarded or handled

#### `frameParser.test.js`
- Valid request frame from fixture
- Valid upload frame from fixture
- CRC bit-flip → `crcValid: false`
- Missing `*` → `FrameParseError`
- Missing `#` → `FrameParseError`
- Length field too small → `FrameParseError`
- Length field too large → `FrameParseError`

#### `requestBuilder.test.js`
- All 10 ODU page requests (0–9) parse cleanly via `parseFrame`
- Generated frames match fixture request frames byte-for-byte

#### `oduRecordDecoder.test.js`
- First record from fixture → all known fields match
- All-zero/blank record → returns object, no throw
- Wrong length input → graceful handling

#### `iduRecordDecoder.test.js`
- Same pattern as ODU

### Phase 2 Exit Criteria

```
npm run test → all tests pass
No test imports from Electron or React
Failed CRC → zero decoded records (enforced at test level)
```

---

## Phase 3 — Serial Transport Hardening (Electron Only)

**Goal:** Make the Electron serial layer protocol-aware without breaking the existing manual workbench.

### Problem to fix

`SerialManager.handleData()` uses `interByteTimeout` (80ms idle flush). This works for manual testing but is fragile for `*EL...#` protocol frames. A slow device could split a frame across the 80ms boundary.

### Changes — Electron only, no React changes

#### Modify `app/electron/serial/frame-codec.js`

Add `elProtocol` as a new frame mode alongside existing modes:

```
mode: 'elProtocol'
```

When mode is `elProtocol`, `splitBufferedFrames` delegates to a new internal scanner that:
- Finds `*EL` in the buffer
- Reads until `#`
- Returns complete `*EL...#` frames
- Returns noise bytes before `*EL` as a separate raw log entry (optional)

Rules:
- Existing modes (`raw`, `fixedLength`, `delimiter`, `interByteTimeout`) must still work exactly as before
- The `elProtocol` mode does not use idle timeout — it is delimiter-based with known structure
- Core protocol scanner logic from `core/error-log-protocol/frameScanner.js` can be reused here

#### Modify `app/electron/serial/serial-ipc.js`

Add a second connect path for protocol mode:

```js
// Existing (keep unchanged)
ipcMain.handle('serial:connect', ...)   // manual mode, inter-byte-timeout

// New
ipcMain.handle('serial:connect-protocol', ...)  // protocol mode, elProtocol frame mode
```

Or alternatively: accept `frameOptions.mode: 'elProtocol'` in the existing `serial:connect` handler (simpler, preferred).

#### No changes to SerialManager class structure in this phase

Do NOT split `SerialManager` into `SerialRequestQueue` + `SerialFrameAssembler` yet. That refactor can come in Phase 5 if needed. Keep scope tight.

### Phase 3 Exit Criteria

```
Manual workbench:
  - Connect with default frame options → inter-byte-timeout mode active
  - Send HEX frame → RX response logged correctly
  - Behavior identical to Phase 0 baseline

Protocol mode smoke test (if a device or loopback is available):
  - Connect with frameOptions.mode = 'elProtocol'
  - Send a request frame ASCII string
  - Receive a complete *EL...#  response as one frame event (not split)

Unit test (in Phase 2 test suite or new file):
  - splitBufferedFrames with mode elProtocol handles the same
    scanner edge cases as frameScanner.test.js
```

---

## Phase 4 — Error Log Session Service (Electron Main Process)

**Goal:** Build the automated diagnostic session orchestrator inside Electron. This is the first real diagnostic workflow. React is not involved yet.

### New file

```
app/electron/diagnostics/error-log-session.js
```

### Responsibilities

```
ErrorLogSession:
  - Accept: serialManager instance, systemId, unitType
  - Send request for page 0
  - Wait for matching upload response
  - Validate CRC via frameParser (from core)
  - Decode records via oduRecordDecoder or iduRecordDecoder (from core)
  - Emit: page-complete, record, error, complete, cancelled
  - On timeout: emit error, stop
  - On cancel: stop cleanly, emit cancelled
  - On CRC fail: emit error, stop (never decode invalid frames)
  - On success: continue to page 1 ... page 9
  - Never send page N+1 before page N response is fully decoded
```

### Session lifecycle contract

```
state: idle → starting → page-0 → page-1 → ... → page-9 → complete
                                                          ↘ failed
                                                          ↘ cancelled
```

### IPC wiring — new file

```
app/electron/diagnostics/error-log-ipc.js
```

New invoke channels (register alongside existing serial channels in `main.js`):

```
diagnostics:error-log:start    { systemId, unitType }
diagnostics:error-log:cancel   {}
diagnostics:error-log:status   {}
```

New event channels (pushed to renderer):

```
diagnostics:error-log:page-complete   { page, records: OduRecord[] }
diagnostics:error-log:error           { reason, page }
diagnostics:error-log:complete        { totalRecords, systemId, unitType }
diagnostics:error-log:cancelled       {}
```

### Preload additions

Add `vrfDiagnostics` to `preload.cjs` alongside existing `vrfSerial`:

```js
contextBridge.exposeInMainWorld('vrfDiagnostics', {
  startErrorLog: (config) => ipcRenderer.invoke('diagnostics:error-log:start', config),
  cancelErrorLog: () => ipcRenderer.invoke('diagnostics:error-log:cancel'),
  getStatus: () => ipcRenderer.invoke('diagnostics:error-log:status'),
  onEvent: (channel, callback) => { /* allowlist guard */ }
})
```

### Phase 4 Exit Criteria

```
Manual node test (no UI):
  - Instantiate ErrorLogSession with a mock serial emitter
  - Feed fixture upload frames in order (pages 0-9)
  - Session emits 'page-complete' 10 times
  - Session emits 'complete' after page 9
  - Total decoded records: 100 ODU records

Timeout test:
  - No response arrives → session emits 'error' with reason TIMEOUT after configurable ms
  - Session is in 'idle' state after failure

Cancel test:
  - cancel() called mid-session → 'cancelled' emitted
  - No further events emitted after cancel

CRC-fail test:
  - Feed a frame with flipped CRC → session emits 'error' with reason CRC_FAIL
  - No records emitted for that page
```

---

## Phase 5 — Diagnostics IPC Contract + Preload Hardening

**Goal:** Make the IPC layer production-grade before building UI on top of it. Prevents drift between UI expectations and Electron capabilities.

### Changes

#### Payload validation in `error-log-ipc.js`

Every `ipcMain.handle` must validate its input before acting:

```js
// Example for start
ipcMain.handle('diagnostics:error-log:start', async (_event, payload) => {
  const { systemId, unitType } = payload ?? {}
  if (!Number.isInteger(systemId) || systemId < 1 || systemId > 255) {
    return { ok: false, error: 'Invalid systemId' }
  }
  if (unitType !== UNIT_ODU && unitType !== UNIT_IDU) {
    return { ok: false, error: 'Invalid unitType' }
  }
  // proceed
})
```

#### Payload validation in existing `serial-ipc.js`

Add the same validation to existing handlers:
- `serial:connect` → validate `path` is a non-empty string
- `serial:send-frame` → validate `frameHex` is valid HEX

#### Preload allowlist for diagnostics events

`vrfDiagnostics.onEvent` must have an explicit allowlist:

```js
const DIAGNOSTICS_EVENTS = [
  'diagnostics:error-log:page-complete',
  'diagnostics:error-log:error',
  'diagnostics:error-log:complete',
  'diagnostics:error-log:cancelled',
]
```

#### Document the IPC contract

Create `app/electron/diagnostics/IPC_CONTRACT.md`:

```
Channel | Direction | Payload | Response
--------|-----------|---------|--------
diagnostics:error-log:start | invoke | { systemId, unitType } | { ok, error? }
...
```

This is the single source of truth for UI integration in Phase 6.

### Phase 5 Exit Criteria

```
All IPC handlers return { ok: false, error: string } for invalid inputs
Preload allowlist blocks unregistered channels
IPC_CONTRACT.md exists and is complete
npm run lint → zero errors
npm run build → success
```

---

## Phase 6 — React Error Logging Feature

**Goal:** Build the user-facing diagnostic workflow in React. UI reads from the IPC contract defined in Phase 5. UI does not parse serial data.

### New directory

```
app/src/features/error-logging/
  api/
    errorLogClient.js       ← wraps window.vrfDiagnostics calls
  model/
    useErrorLogSession.js   ← React hook, manages session state
  ui/
    ErrorLogPage.jsx        ← top-level page view
    ErrorLogToolbar.jsx     ← start/cancel, system selector, unit type selector
    SessionProgressBar.jsx  ← pages 0-9 progress indicator
    ErrorRecordTable.jsx    ← decoded records table
    RawFramePanel.jsx       ← TX/RX raw frame log (collapsible)
    SessionStatusBar.jsx    ← current state, last error
```

### File responsibilities

#### `api/errorLogClient.js`

- Reads `window.vrfDiagnostics`
- Returns `null` if bridge unavailable (Electron not running)
- Exports typed functions that mirror the IPC contract

```js
export function getErrorLogClient() { ... }
// Returns: { startErrorLog, cancelErrorLog, getStatus, onEvent } | null
```

#### `model/useErrorLogSession.js`

- Initializes client from `getErrorLogClient()`
- Manages local state: `sessionState`, `currentPage`, `records`, `error`
- Subscribes to all `diagnostics:error-log:*` events
- Exposes: `{ state, page, records, error, start, cancel }`
- Does NOT parse frames or decode records — that already happened in Electron

#### `ui/ErrorLogPage.jsx`

Layout only. Composes sub-components. No business logic.

```
┌─────────────────────────────────┐
│  ErrorLogToolbar                │
│  (system select, unit, start)   │
├─────────────────────────────────┤
│  SessionProgressBar (pages 0-9) │
├──────────────┬──────────────────┤
│ ErrorRecord  │ RawFramePanel    │
│ Table        │ (collapsible)    │
└──────────────┴──────────────────┘
│  SessionStatusBar               │
└─────────────────────────────────┘
```

### Navigation

Add a simple tab/route in `AppShell.jsx`:

```
Tab 1: Serial Workbench (existing, keep unchanged)
Tab 2: Error Log Diagnostic (new ErrorLogPage)
```

No router library needed yet. Simple `useState` active tab is sufficient.

### Phase 6 Exit Criteria

```
UI smoke test (with fixture-driven mock or real device):
  - User selects system and unit type
  - User clicks Start
  - Progress bar advances page 0 → 9
  - Records appear in table as each page completes
  - User can click Cancel mid-session → UI shows cancelled state
  - RawFramePanel shows TX/RX hex strings
  - Serial Workbench tab still works

No UI component calls window.vrfSerial or window.vrfDiagnostics directly
  (all calls go through api/errorLogClient.js)
No UI component parses HEX or decodes protocol records
```

---

## Phase 7 — Logging and Persistence (Electron Main Process)

**Goal:** Save session data to disk. Electron owns all file writes.

### New files

```
app/electron/diagnostics/diagnostic-log-writer.js
app/electron/diagnostics/excel-exporter.js
```

### `diagnostic-log-writer.js`

- Creates a session folder per run: `{appDataPath}/sessions/{YYYY-MM-DD_HH-MM-SS}/`
- Writes `raw-frames.jsonl` — one JSON line per TX/RX event
- Writes `records.json` — full decoded record array after session completes
- Appends safely — never truncates an existing file
- Called by `ErrorLogSession` hooks: `onPageComplete`, `onComplete`, `onError`

### `excel-exporter.js`

- Adds `exceljs` as a dependency (preferred over `xlsx` for streaming support)
- Reads a `records.json` file
- Writes `records.xlsx` to the same session folder
- Triggered by an explicit user export action (not auto-save)
- Export errors returned as IPC response, not thrown

### New IPC channels

```
diagnostics:error-log:export   { sessionPath }
  → { ok, filePath?, error? }
```

### Phase 7 Exit Criteria

```
After a completed session:
  - Session folder exists on disk
  - raw-frames.jsonl contains all TX/RX events
  - records.json contains all decoded records
  - App can be closed and folder still exists

Export:
  - Excel file opens correctly in Excel/LibreOffice
  - Columns match decoded record fields
  - Unknown/null fields show as blank, not as "undefined" or "[object Object]"

Edge cases:
  - Export called with no completed session → { ok: false, error: 'No session to export' }
  - Disk write error → { ok: false, error: message }, no crash
```

---

## Phase 8 — Error Code Dictionary

**Goal:** Human-readable error labels alongside raw codes.

### New file

```
app/core/error-log-protocol/errorCodes.js
```

### Structure

```js
// errorCodes.js
export const ERROR_CODES = {
  'C4': { label: 'High Pressure Protection', severity: 'error', note: '...' },
  'C7': { label: 'Low Pressure Protection', severity: 'error', note: '...' },
  'C8': { label: 'Discharge Temperature High', severity: 'warning', note: '...' },
  'C3': { label: 'Compressor Overcurrent', severity: 'error', note: '...' },
  'C6': { label: 'Fan Motor Fault', severity: 'warning', note: '...' },
  'F1': { label: 'Communication Fault', severity: 'error', note: '...' },
  // ...
}

export function resolveErrorCode(code) {
  return ERROR_CODES[code] ?? { label: 'Unknown', severity: 'unknown', note: null }
}
```

Rules:
- Unknown codes → `{ label: 'Unknown', severity: 'unknown' }`, never hidden
- Raw code always preserved in decoded record
- Dictionary used in `oduRecordDecoder.js` and `iduRecordDecoder.js` as enrichment
- Dictionary is testable in isolation

### Phase 8 Exit Criteria

```
resolveErrorCode('C4') → { label: 'High Pressure Protection', severity: 'error', ... }
resolveErrorCode('ZZ') → { label: 'Unknown', severity: 'unknown', note: null }
Records table shows: raw code + label columns side by side
Unknown codes are searchable in UI (raw code visible)
```

---

## Phase 9 — Security and Packaging

**Goal:** Prepare for real desktop distribution.

### Security tasks (Electron)

- [ ] Add `Content-Security-Policy` header in `main.js` via `session.defaultSession.webRequest.onHeadersReceived`
- [ ] Disable navigation to non-app URLs: `mainWindow.webContents.on('will-navigate', ...)`
- [ ] Disable or sandbox `window.open`: `mainWindow.webContents.setWindowOpenHandler(...)`
- [ ] Add `sandbox: true` to `BrowserWindow` options if compatible with current preload approach
- [ ] Validate all `ipcMain.handle` inputs (done in Phase 5 — verify completeness here)

### Packaging tasks

- [ ] Add `electron-builder` as dev dependency
- [ ] Add `build` config to `package.json`:
  - `appId`, `productName`, `directories.output`
  - `files` array that includes `electron/`, `src/`, `dist/`, `core/`
  - `extraResources` if needed
- [ ] Add `rebuild` script for native modules: `electron-rebuild -f -w serialport`
- [ ] Define `appData` directory for session logs
- [ ] Test packaged app on macOS (and Windows if target)

### Phase 9 Exit Criteria

```
Packaged app:
  - Opens without errors
  - Lists COM ports
  - Connects to a device
  - Runs an error log session end-to-end
  - Excel export works from packaged build

Security:
  - DevTools console shows no CSP violations
  - Navigating to external URL is blocked
```

---

## Phase 10 — UX Hardening and Performance

**Goal:** Make the app comfortable for field engineers. No new features, only robustness.

### Tasks

- [ ] Replace `alert()` / browser-confirm patterns with inline error messages or toast notifications
- [ ] Add React error boundary around `ErrorLogPage` and `SerialWorkbench`
- [ ] Virtualize `ErrorRecordTable` if record count exceeds ~200 rows (use `react-window` or similar)
- [ ] Cap raw frame log in `RawFramePanel` to last 500 entries
- [ ] Move Excel export work entirely off renderer thread (already in Electron — verify)
- [ ] Add loading/spinner states for: port refresh, connect, session start
- [ ] Add retry UX for timeouts: "Retry" button after session error
- [ ] Add keyboard shortcuts for Start / Cancel
- [ ] Ensure tab order is correct on all panels

### Phase 10 Exit Criteria

```
UI remains responsive during a full 10-page session download
Large record table (100+ rows) scrolls smoothly
All error states show user-friendly messages (no raw error codes in UI)
Retry works after a timeout without requiring app restart
```

---

## Dependency Map

```
Phase 0  ──────────────────────────────────────── Project hygiene
Phase 1  ← Phase 0                                Protocol core (pure JS)
Phase 2  ← Phase 1                                Tests (lock Phase 1)
Phase 3  ← Phase 2                                Serial transport hardening
Phase 4  ← Phase 3 + Phase 2                      Session orchestration (Electron)
Phase 5  ← Phase 4                                IPC hardening
Phase 6  ← Phase 5                                React UI feature
Phase 7  ← Phase 6 + Phase 4                      File logging + Excel
Phase 8  ← Phase 1 (can be done parallel to 6-7)  Error code dictionary
Phase 9  ← Phase 7                                Security + packaging
Phase 10 ← Phase 9                                UX hardening
```

---

## What This Plan Prohibits

| Temptation | Why it's blocked |
|---|---|
| Building Error Log UI before Phase 5 | IPC contract not defined — UI will drift |
| Adding Excel export before Phase 7 | Session data model not stable until Phase 6 |
| Splitting `SerialManager` in Phase 0/1 | Unnecessary scope creep before core exists |
| Adding charts or trend graphs | Not in PRD, deferred indefinitely |
| Adding cloud sync or database | Not in PRD |
| Using `alert()` for production errors | Deferred to Phase 10 UX pass |
| Skipping tests (Phase 2) | Protocol bugs surface as silent bad data in UI |
| Moving logging to renderer (browser download) | Electron must own all file writes |
| Hardcoding `localhost:5173` forever | Phase 9 — packaging config fixes this |

---

## Quick Reference: Phase Completion Checklist

```
[x] Phase 0  — lint + build clean, stale files removed
[ ] Phase 1  — core parser decodes fixture, all 100 ODU records correct
[ ] Phase 2  — npm run test passes, all edge cases covered
[ ] Phase 3  — elProtocol frame mode works, manual workbench unchanged
[ ] Phase 4  — session downloads 10 pages, timeout/cancel/CRC-fail handled
[ ] Phase 5  — all IPC payloads validated, contract doc written
[ ] Phase 6  — React UI shows decoded records, cancel works, workbench tab intact
[ ] Phase 7  — session folder on disk, Excel export opens correctly
[x] Phase 8  — error codes resolve, unknown codes visible in UI
[x] Phase 9  — packaged app works end-to-end on target OS
[x] Phase 10 — no UI freezes, all errors user-friendly, retry works
```
