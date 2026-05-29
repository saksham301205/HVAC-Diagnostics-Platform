const HEX_PATTERN = /^[0-9A-F]+$/i;

export function normalizeField(chars) {
  return String(chars ?? "").trim();
}

export function isBlankField(chars) {
  const value = normalizeField(chars);

  return value.length === 0 || /^0+$/.test(value);
}

export function decodeTimestamp(chars) {
  const value = normalizeField(chars);

  if (isBlankField(value)) {
    return null;
  }

let digits;
  if (/[A-F]/i.test(value)) {
    const parts = value.match(/.{1,2}/g) || [];
    digits = parts.map(s => parseInt(s, 16).toString().padStart(2, '0')).join('');
  } else {
    digits = value.replace(/\D/g, "");
  }

  if (digits.length === 14) {
    return formatTimestampParts(
      digits.slice(0, 4),
      digits.slice(4, 6),
      digits.slice(6, 8),
      digits.slice(8, 10),
      digits.slice(10, 12),
      digits.slice(12, 14),
    );
  }

  if (digits.length === 12) {
    return formatTimestampParts(
      `20${digits.slice(0, 2)}`,
      digits.slice(2, 4),
      digits.slice(4, 6),
      digits.slice(6, 8),
      digits.slice(8, 10),
      digits.slice(10, 12),
    );
  }

  if (digits.length === 10) {
    return formatTimestampParts(
      `20${digits.slice(0, 2)}`,
      digits.slice(2, 4),
      digits.slice(4, 6),
      digits.slice(6, 8),
      digits.slice(8, 10),
      "00",
    );
  }

  return value;
}

export function decodeErrorCode(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  if (isBlankField(value)) {
    return null;
  }

  return value.replace(/^0+(?=[0-9A-F])/i, "");
}

export function decodeUnitId(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return isBlankField(value) ? null : value;
}

export function decodeNumber(chars) {
  const value = normalizeCompact(chars);

  if (isBlankField(value)) {
    return null;
  }

  if (HEX_PATTERN.test(value)) {
    return Number.parseInt(value, 16);
  }

  return null;
}

export function decodeTemperature(chars) {
  return decodeNumber(chars);
}

export function decodeStatusFlag(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return isBlankField(value) ? null : value;
}

export function decodeReserved(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return isBlankField(value) ? null : value;
}

function normalizeCompact(chars) {
  return normalizeField(chars).replace(/\s/g, "");
}

function formatTimestampParts(year, month, day, hour, minute, second) {
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}
