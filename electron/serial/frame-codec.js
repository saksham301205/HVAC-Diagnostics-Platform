const HEX_SEPARATOR_PATTERN = /[\s,;:_-]/g;
const HEX_PREFIX_PATTERN = /0x/gi;
const EL_FRAME_PREFIX = Buffer.from("*EL", "ascii");
const EL_FRAME_END = "#".charCodeAt(0);

const DEFAULT_FRAME_OPTIONS = {
  mode: "interByteTimeout",
  fixedLength: null,
  delimiterHex: null,
  responseIdleMs: 80,
};

const FRAME_MODES = new Set([
  "raw",
  "fixedLength",
  "delimiter",
  "interByteTimeout",
  "elProtocol",
]);

export function normalizeHex(value) {
  return String(value ?? "")
    .replace(HEX_PREFIX_PATTERN, "")
    .replace(HEX_SEPARATOR_PATTERN, "")
    .toUpperCase();
}

export function isValidHexFrame(value) {
  const normalized = normalizeHex(value);

  return (
    normalized.length > 0 &&
    normalized.length % 2 === 0 &&
    /^[0-9A-F]+$/.test(normalized)
  );
}

export function hexToBuffer(value) {
  if (!isValidHexFrame(value)) {
    throw new Error("Invalid HEX frame. Use even-length HEX bytes, for example: AA 01 00 55.");
  }

  return Buffer.from(normalizeHex(value), "hex");
}

export function bufferToHex(buffer) {
  const hex = Buffer.from(buffer).toString("hex").toUpperCase();
  return hex.match(/.{1,2}/g)?.join(" ") ?? "";
}

export function resolveFrameOptions(options = {}) {
  const mode = FRAME_MODES.has(options.mode) ? options.mode : DEFAULT_FRAME_OPTIONS.mode;
  const responseIdleMs = Number.isFinite(Number(options.responseIdleMs))
    ? Math.max(10, Number(options.responseIdleMs))
    : DEFAULT_FRAME_OPTIONS.responseIdleMs;

  const resolved = {
    ...DEFAULT_FRAME_OPTIONS,
    ...options,
    mode,
    responseIdleMs,
    fixedLength: null,
    delimiter: null,
  };

  if (mode === "fixedLength") {
    const fixedLength = Number(options.fixedLength);

    if (!Number.isInteger(fixedLength) || fixedLength <= 0) {
      throw new Error("fixedLength frame mode requires a positive fixedLength value.");
    }

    resolved.fixedLength = fixedLength;
  }

  if (mode === "delimiter") {
    if (!isValidHexFrame(options.delimiterHex)) {
      throw new Error("delimiter frame mode requires a valid delimiterHex value.");
    }

    resolved.delimiter = hexToBuffer(options.delimiterHex);
  }

  return resolved;
}

export function splitBufferedFrames(buffer, frameOptions) {
  if (!buffer.length) {
    return { frames: [], remainder: Buffer.alloc(0) };
  }

  if (frameOptions.mode === "raw") {
    return { frames: [buffer], remainder: Buffer.alloc(0) };
  }

  if (frameOptions.mode === "fixedLength") {
    const frames = [];
    let offset = 0;

    while (buffer.length - offset >= frameOptions.fixedLength) {
      frames.push(buffer.subarray(offset, offset + frameOptions.fixedLength));
      offset += frameOptions.fixedLength;
    }

    return {
      frames,
      remainder: buffer.subarray(offset),
    };
  }

  if (frameOptions.mode === "delimiter") {
    return splitDelimitedFrames(buffer, frameOptions.delimiter);
  }

  if (frameOptions.mode === "elProtocol") {
    return splitElProtocolFrames(buffer);
  }

  return {
    frames: [],
    remainder: buffer,
  };
}

function splitElProtocolFrames(buffer) {
  const frames = [];
  let offset = 0;

  while (offset < buffer.length) {
    const frameStart = findBufferIndex(buffer, EL_FRAME_PREFIX, offset);

    if (frameStart < 0) {
      return {
        frames,
        remainder: trailingPrefixCandidate(buffer.subarray(offset)),
      };
    }

    const frameEnd = buffer.indexOf(EL_FRAME_END, frameStart + EL_FRAME_PREFIX.length);

    if (frameEnd < 0) {
      return {
        frames,
        remainder: buffer.subarray(frameStart),
      };
    }

    frames.push(buffer.subarray(frameStart, frameEnd + 1));
    offset = frameEnd + 1;
  }

  return { frames, remainder: Buffer.alloc(0) };
}

function splitDelimitedFrames(buffer, delimiter) {
  const frames = [];
  let remainder = buffer;
  let delimiterIndex = findBufferIndex(remainder, delimiter);

  while (delimiterIndex >= 0) {
    const frameEnd = delimiterIndex + delimiter.length;
    frames.push(remainder.subarray(0, frameEnd));
    remainder = remainder.subarray(frameEnd);
    delimiterIndex = findBufferIndex(remainder, delimiter);
  }

  return { frames, remainder };
}

function findBufferIndex(buffer, search, startIndex = 0) {
  if (!search.length || buffer.length < search.length) {
    return -1;
  }

  for (let index = startIndex; index <= buffer.length - search.length; index += 1) {
    let matches = true;

    for (let searchIndex = 0; searchIndex < search.length; searchIndex += 1) {
      if (buffer[index + searchIndex] !== search[searchIndex]) {
        matches = false;
        break;
      }
    }

    if (matches) {
      return index;
    }
  }

  return -1;
}

function trailingPrefixCandidate(buffer) {
  const maxLength = Math.min(EL_FRAME_PREFIX.length - 1, buffer.length);

  for (let length = maxLength; length > 0; length -= 1) {
    const suffix = buffer.subarray(buffer.length - length);
    const prefix = EL_FRAME_PREFIX.subarray(0, length);

    if (suffix.equals(prefix)) {
      return suffix;
    }
  }

  return Buffer.alloc(0);
}
