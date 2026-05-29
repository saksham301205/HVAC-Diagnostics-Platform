# IPC Contract

This document is the source of truth for renderer integration with Electron IPC.

## Diagnostics Invokes

| Channel | Direction | Payload | Response |
| --- | --- | --- | --- |
| `diagnostics:error-log:start` | Renderer invoke | `{ systemId: number, unitType: 0x09 \| 0x01, timeoutMs?: number }` | `{ ok: true, status }` or `{ ok: false, error: string }` |
| `diagnostics:error-log:cancel` | Renderer invoke | none | `{ ok: true, status }` |
| `diagnostics:error-log:status` | Renderer invoke | none | `{ ok: true, status }` |
| `diagnostics:error-log:export` | Renderer invoke | `{ sessionPath?: string }` | `{ ok: true, filePath: string }` or `{ ok: false, error: string }` |

## Diagnostics Events

| Channel | Direction | Payload |
| --- | --- | --- |
| `diagnostics:error-log:page-complete` | Main send | `{ timestamp, page, systemId, unitType, records }` |
| `diagnostics:error-log:error` | Main send | `{ timestamp, reason, message, page, systemId, unitType, state }` |
| `diagnostics:error-log:complete` | Main send | `{ timestamp, systemId, unitType, totalRecords, records, state }` |
| `diagnostics:error-log:cancelled` | Main send | `{ timestamp, systemId, unitType, page, state }` |

## Serial Invokes

| Channel | Direction | Payload | Response |
| --- | --- | --- | --- |
| `serial:list-ports` | Renderer invoke | none | `{ ok: true, ports }` or `{ ok: false, ports: [], error: string }` |
| `serial:connect` | Renderer invoke | `{ path: string, options?: object, frameOptions?: object }` | `{ ok: true, status }` or `{ ok: false, error: string }` |
| `serial:disconnect` | Renderer invoke | none | `{ ok: true, status }` or `{ ok: false, error: string }` |
| `serial:send-frame` | Renderer invoke | `{ requestId?: string, frameHex: string, timeoutMs?: number, metadata?: object }` | `{ ok: true, requestId }` or `{ ok: false, error: string }` |
| `serial:get-status` | Renderer invoke | none | `{ ok: true, status }` |

## Serial Events

| Channel | Direction | Payload |
| --- | --- | --- |
| `serial:status` | Main send | `{ connected, port, message }` |
| `serial:sent` | Main send | `{ timestamp, requestId, rawHex, direction, port, metadata }` |
| `serial:data` | Main send | `{ timestamp, requestId, rawHex, direction, port, metadata }` |
| `serial:error` | Main send | `{ timestamp, code, message, port }` |
| `serial:timeout` | Main send | `{ timestamp, requestId, timeoutMs, port, metadata }` |
| `serial:ports-changed` | Main send | `{ ports }` |

## Validation Rules

- `diagnostics:error-log:start.systemId` must be an integer from `1` to `255`.
- `diagnostics:error-log:start.unitType` must be `0x09` for ODU or `0x01` for IDU.
- `diagnostics:error-log:start.timeoutMs`, when provided, must be a positive integer.
- `serial:connect.path` must be a non-empty string.
- `serial:send-frame.frameHex` must be a non-empty, even-length HEX string.
- Preload event subscriptions are allowlisted. Unsupported event channels throw before reaching `ipcRenderer`.
