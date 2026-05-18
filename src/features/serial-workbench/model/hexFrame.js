const HEX_SEPARATOR_PATTERN = /[\s,;:_-]/g;
const HEX_PREFIX_PATTERN = /0x/gi;

export function normalizeHexFrame(value) {
  return String(value ?? "")
    .replace(HEX_PREFIX_PATTERN, "")
    .replace(HEX_SEPARATOR_PATTERN, "")
    .toUpperCase();
}

export function isValidHexFrameInput(value) {
  const normalized = normalizeHexFrame(value);

  return normalized.length > 0 && normalized.length % 2 === 0 && /^[0-9A-F]+$/.test(normalized);
}
