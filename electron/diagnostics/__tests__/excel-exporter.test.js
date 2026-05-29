import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { exportSessionToExcel } from "../excel-exporter.js";

let tmpDir;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vrf-excel-test-"));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

const SAMPLE_RECORDS = [
  {
    index: 0,
    raw: "ABCDEFG",
    timestamp: "2024-01-01T00:00:00",
    errorCode: "C4",
    unitId: "IDU-01",
    runHours: 1200,
  },
  {
    index: 1,
    raw: "HIJKLMN",
    timestamp: "2024-01-02T00:00:00",
    errorCode: null,
    unitId: "ODU-01",
    runHours: 980,
  },
];

describe("exportSessionToExcel", () => {
  it("writes records.xlsx when records.json is present", async () => {
    await fs.writeFile(
      path.join(tmpDir, "records.json"),
      JSON.stringify(SAMPLE_RECORDS),
      "utf8",
    );

    const result = await exportSessionToExcel(tmpDir);

    expect(result.ok).toBe(true);
    expect(result.filePath).toBe(path.join(tmpDir, "records.xlsx"));

    const stat = await fs.stat(result.filePath);
    expect(stat.size).toBeGreaterThan(0);
  });

  it("returns { ok: false } when records.json does not exist", async () => {
    const result = await exportSessionToExcel(tmpDir);
    expect(result.ok).toBe(false);
    expect(result.error).toBe("No session to export");
  });

  it("returns { ok: false } when records.json is empty array", async () => {
    await fs.writeFile(
      path.join(tmpDir, "records.json"),
      JSON.stringify([]),
      "utf8",
    );

    const result = await exportSessionToExcel(tmpDir);
    expect(result.ok).toBe(false);
    expect(result.error).toBe("No records to export");
  });

  it("returns { ok: false } when records.json is invalid JSON", async () => {
    await fs.writeFile(
      path.join(tmpDir, "records.json"),
      "NOT_JSON{{{",
      "utf8",
    );

    const result = await exportSessionToExcel(tmpDir);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("not valid JSON");
  });

  it("returns { ok: false } for a non-existent session path", async () => {
    const result = await exportSessionToExcel("/nonexistent/path/xyz");
    expect(result.ok).toBe(false);
    expect(typeof result.error).toBe("string");
  });
});
