import { Buffer } from "node:buffer";

import { describe, expect, it } from "vitest";

import { REQUEST_FRAMES } from "../fixtures/protocolFixtures.js";
import { FrameScanner } from "../frameScanner.js";

describe("FrameScanner", () => {
  it("returns a full frame from one chunk", () => {
    const scanner = new FrameScanner();

    expect(scanner.push(REQUEST_FRAMES[0])).toEqual([REQUEST_FRAMES[0]]);
  });

  it("holds state across a frame split into two chunks", () => {
    const scanner = new FrameScanner();

    expect(scanner.push(REQUEST_FRAMES[0].slice(0, 5))).toEqual([]);
    expect(scanner.push(REQUEST_FRAMES[0].slice(5))).toEqual([REQUEST_FRAMES[0]]);
  });

  it("holds state across five single-byte chunks and a final remainder", () => {
    const scanner = new FrameScanner();

    for (const char of REQUEST_FRAMES[0].slice(0, 5)) {
      expect(scanner.push(char)).toEqual([]);
    }

    expect(scanner.push(REQUEST_FRAMES[0].slice(5))).toEqual([REQUEST_FRAMES[0]]);
  });

  it("returns two concatenated frames from one chunk", () => {
    const scanner = new FrameScanner();

    expect(scanner.push(`${REQUEST_FRAMES[0]}${REQUEST_FRAMES[1]}`)).toEqual([
      REQUEST_FRAMES[0],
      REQUEST_FRAMES[1],
    ]);
  });

  it("discards noise before an EL frame", () => {
    const scanner = new FrameScanner();

    expect(scanner.push(Buffer.from(`noise\r\n${REQUEST_FRAMES[0]}`, "ascii"))).toEqual([
      REQUEST_FRAMES[0],
    ]);
  });

  it("keeps an incomplete frame pending across calls", () => {
    const scanner = new FrameScanner();

    expect(scanner.push("*EL090100")).toEqual([]);
    expect(scanner.push("7477#")).toEqual([REQUEST_FRAMES[0]]);
  });

  it("reset discards pending state", () => {
    const scanner = new FrameScanner();

    expect(scanner.push("*EL090100")).toEqual([]);
    scanner.reset();
    expect(scanner.push("7477#")).toEqual([]);
    expect(scanner.push(REQUEST_FRAMES[0])).toEqual([REQUEST_FRAMES[0]]);
  });

  it("discards non-EL star commands before the next EL frame", () => {
    const scanner = new FrameScanner();

    expect(scanner.push(`*XX090100FFFF#${REQUEST_FRAMES[0]}`)).toEqual([REQUEST_FRAMES[0]]);
  });
});
