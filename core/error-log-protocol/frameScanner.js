import { Buffer } from "node:buffer";

import { FRAME_CMD, FRAME_END, FRAME_START } from "./protocolConstants.js";

const FRAME_PREFIX = `${FRAME_START}${FRAME_CMD}`;

export class FrameScanner {
  constructor() {
    this.reset();
  }

  push(chunk) {
    const input = Buffer.isBuffer(chunk) ? chunk.toString("ascii") : String(chunk ?? "");
    const frames = [];

    for (const char of input) {
      if (this.isActive) {
        this.frameBuffer += char;

        if (char === FRAME_END) {
          frames.push(this.frameBuffer);
          this.frameBuffer = "";
          this.isActive = false;
          this.prefixIndex = 0;
        }

        continue;
      }

      this.consumeSeekChar(char);
    }

    return frames;
  }

  reset() {
    this.frameBuffer = "";
    this.isActive = false;
    this.prefixIndex = 0;
  }

  consumeSeekChar(char) {
    if (char === FRAME_PREFIX[this.prefixIndex]) {
      this.prefixIndex += 1;

      if (this.prefixIndex === FRAME_PREFIX.length) {
        this.isActive = true;
        this.frameBuffer = FRAME_PREFIX;
        this.prefixIndex = 0;
      }

      return;
    }

    this.prefixIndex = char === FRAME_START ? 1 : 0;
  }
}
