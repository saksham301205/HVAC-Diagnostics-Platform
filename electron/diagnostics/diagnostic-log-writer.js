import fs from "node:fs/promises";
import path from "node:path";

/**
 * DiagnosticLogWriter — owns all disk writes for a single diagnostic session.
 * Never throws. All errors are caught and returned as { ok: false, error }.
 */
export class DiagnosticLogWriter {
  #sessionPath;
  #rawFramesPath;
  #recordsPath;

  constructor(sessionPath) {
    this.#sessionPath = sessionPath;
    this.#rawFramesPath = path.join(sessionPath, "raw-frames.jsonl");
    this.#recordsPath = path.join(sessionPath, "records.json");
  }

  getSessionPath() {
    return this.#sessionPath;
  }

  /**
   * Append a single TX or RX event to raw-frames.jsonl.
   * Safe to call concurrently — each call is one atomic append.
   * @param {object} payload - serial:sent or serial:data payload
   * @returns {Promise<{ ok: boolean, error?: string }>}
   */
  async appendRawFrame(payload) {
    try {
      const line = JSON.stringify({
        timestamp: payload.timestamp ?? new Date().toISOString(),
        direction: payload.direction ?? "unknown",
        rawHex: payload.rawHex ?? "",
        rawAscii: payload.rawAscii ?? "",
        requestId: payload.requestId ?? null,
        port: payload.port ?? null,
        metadata: payload.metadata ?? null,
      });

      await fs.appendFile(this.#rawFramesPath, line + "\n", "utf8");
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  /**
   * Write the full decoded record array to records.json.
   * Overwrites if the file already exists (only called once per session).
   * @param {object[]} records
   * @returns {Promise<{ ok: boolean, error?: string }>}
   */
  async writeRecords(records) {
    try {
      await fs.writeFile(
        this.#recordsPath,
        JSON.stringify(records ?? [], null, 2),
        "utf8",
      );
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }
}

/**
 * Create a timestamped session folder and return a configured writer.
 * @param {string} appDataPath - Electron app.getPath('userData')
 * @returns {Promise<DiagnosticLogWriter>}
 */
export async function createSessionWriter(appDataPath) {
  const timestamp = formatSessionTimestamp(new Date());
  const sessionPath = path.join(appDataPath, "sessions", timestamp);

  await fs.mkdir(sessionPath, { recursive: true });

  return new DiagnosticLogWriter(sessionPath);
}

function formatSessionTimestamp(date) {
  const pad = (n) => String(n).padStart(2, "0");
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  const s = pad(date.getSeconds());

  return `${y}-${m}-${d}_${h}-${min}-${s}`;
}
