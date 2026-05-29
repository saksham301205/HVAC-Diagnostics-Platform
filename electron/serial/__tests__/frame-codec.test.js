import { describe, expect, it } from "vitest";

import { REQUEST_FRAMES } from "../../../core/error-log-protocol/fixtures/protocolFixtures.js";
import {
  resolveFrameOptions,
  splitBufferedFrames,
} from "../frame-codec.js";

describe("frame-codec elProtocol mode", () => {
  it("resolves elProtocol as an accepted frame mode", () => {
    expect(resolveFrameOptions({ mode: "elProtocol" }).mode).toBe("elProtocol");
  });

  it("keeps the default manual workbench frame mode unchanged", () => {
    expect(resolveFrameOptions().mode).toBe("interByteTimeout");
  });

  it("returns a full EL frame from one chunk", () => {
    const result = splitAscii(REQUEST_FRAMES[0]);

    expect(result.frames).toEqual([REQUEST_FRAMES[0]]);
    expect(result.remainder).toBe("");
  });

  it("holds an EL frame split across chunks", () => {
    let state = splitAscii(REQUEST_FRAMES[0].slice(0, 4));

    expect(state.frames).toEqual([]);
    expect(state.remainder).toBe("*EL0");

    state = splitAscii(`${state.remainder}${REQUEST_FRAMES[0].slice(4)}`);

    expect(state.frames).toEqual([REQUEST_FRAMES[0]]);
    expect(state.remainder).toBe("");
  });

  it("holds single-byte prefix chunks until the frame completes", () => {
    let remainder = "";

    for (const char of REQUEST_FRAMES[0].slice(0, 5)) {
      const result = splitAscii(`${remainder}${char}`);
      expect(result.frames).toEqual([]);
      remainder = result.remainder;
    }

    const result = splitAscii(`${remainder}${REQUEST_FRAMES[0].slice(5)}`);

    expect(result.frames).toEqual([REQUEST_FRAMES[0]]);
    expect(result.remainder).toBe("");
  });

  it("returns two concatenated EL frames from one buffer", () => {
    const result = splitAscii(`${REQUEST_FRAMES[0]}${REQUEST_FRAMES[1]}`);

    expect(result.frames).toEqual([REQUEST_FRAMES[0], REQUEST_FRAMES[1]]);
    expect(result.remainder).toBe("");
  });

  it("discards noise before an EL frame", () => {
    const result = splitAscii(`noise\r\n${REQUEST_FRAMES[0]}`);

    expect(result.frames).toEqual([REQUEST_FRAMES[0]]);
    expect(result.remainder).toBe("");
  });

  it("keeps a trailing partial EL prefix and discards prior noise", () => {
    const result = splitAscii("noise*E");

    expect(result.frames).toEqual([]);
    expect(result.remainder).toBe("*E");
  });

  it("discards non-EL star commands before the next EL frame", () => {
    const result = splitAscii(`*XX090100FFFF#${REQUEST_FRAMES[0]}`);

    expect(result.frames).toEqual([REQUEST_FRAMES[0]]);
    expect(result.remainder).toBe("");
  });

  it("leaves interByteTimeout splitting behavior unchanged", () => {
    const buffer = Buffer.from(REQUEST_FRAMES[0], "ascii");
    const result = splitBufferedFrames(buffer, resolveFrameOptions({ mode: "interByteTimeout" }));

    expect(result.frames).toEqual([]);
    expect(result.remainder).toBe(buffer);
  });
});

function splitAscii(value) {
  const result = splitBufferedFrames(
    Buffer.from(value, "ascii"),
    resolveFrameOptions({ mode: "elProtocol" }),
  );

  return {
    frames: result.frames.map((frame) => frame.toString("ascii")),
    remainder: result.remainder.toString("ascii"),
  };
}
