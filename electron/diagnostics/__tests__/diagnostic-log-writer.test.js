import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createSessionWriter,
  DiagnosticLogWriter,
} from "../diagnostic-log-writer.js";

let tmpDir;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vrf-test-"));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

describe("DiagnosticLogWriter", () => {
  it("appends raw frames to raw-frames.jsonl", async () => {
    const writer = new DiagnosticLogWriter(tmpDir);

    await writer.appendRawFrame({
      timestamp: "2024-01-01T00:00:00.000Z",
      direction: "tx",
      rawHex: "2A 45 4C",
      requestId: "req-1",
      port: "/dev/tty0",
      metadata: { diagnostic: "error-log" },
    });

    await writer.appendRawFrame({
      timestamp: "2024-01-01T00:00:01.000Z",
      direction: "rx",
      rawHex: "2A 45 4C 09",
      requestId: "req-1",
    });

    const content = await fs.readFile(
      path.join(tmpDir, "raw-frames.jsonl"),
      "utf8",
    );
    const lines = content.trim().split("\n");
    expect(lines).toHaveLength(2);

    const first = JSON.parse(lines[0]);
    expect(first.direction).toBe("tx");
    expect(first.rawHex).toBe("2A 45 4C");

    const second = JSON.parse(lines[1]);
    expect(second.direction).toBe("rx");
  });

  it("writes records.json with formatted JSON", async () => {
    const writer = new DiagnosticLogWriter(tmpDir);
    const records = [
      { index: 0, raw: "ABC", timestamp: "2024-01-01", errorCode: "C4" },
      { index: 1, raw: "DEF", timestamp: "2024-01-02", errorCode: null },
    ];

    const result = await writer.writeRecords(records);
    expect(result.ok).toBe(true);

    const content = await fs.readFile(
      path.join(tmpDir, "records.json"),
      "utf8",
    );
    const parsed = JSON.parse(content);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].errorCode).toBe("C4");
    expect(parsed[1].errorCode).toBeNull();
  });

  it("returns { ok: false } when append to unwritable path", async () => {
    // Use a path that cannot be created
    const writer = new DiagnosticLogWriter("/nonexistent/path/xyz");
    const result = await writer.appendRawFrame({ direction: "tx", rawHex: "AA" });
    expect(result.ok).toBe(false);
    expect(typeof result.error).toBe("string");
  });

  it("getSessionPath returns the path passed to constructor", () => {
    const writer = new DiagnosticLogWriter("/some/path");
    expect(writer.getSessionPath()).toBe("/some/path");
  });
});

describe("createSessionWriter", () => {
  it("creates a timestamped session folder and returns a writer", async () => {
    const writer = await createSessionWriter(tmpDir);
    const sessionPath = writer.getSessionPath();

    expect(sessionPath.startsWith(tmpDir)).toBe(true);

    const stat = await fs.stat(sessionPath);
    expect(stat.isDirectory()).toBe(true);

    // Folder name matches YYYY-MM-DD_HH-MM-SS format
    const folderName = path.basename(sessionPath);
    expect(folderName).toMatch(/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/);
  });
});
