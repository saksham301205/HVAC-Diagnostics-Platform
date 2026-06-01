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

  if (value.length === 0 || /^0+$/.test(value)) {
    return 0;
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

  if (value.length === 0 || /^0+$/.test(value)) {
    return 0;
  }

  return value.replace(/^0+(?=[0-9A-F])/i, "");
}

export function decodeUnitId(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return value.length === 0 || /^0+$/.test(value) ? 0 : value;
}

export function decodeNumber(chars) {
  const value = normalizeCompact(chars);

  if (value.length === 0) {
    return 0;
  }

  const signMatch = value.match(/^[+-]/);
  const sign = signMatch ? signMatch[0] : "";
  const digits = sign ? value.slice(1) : value;

  if (/^0+$/.test(digits)) {
    return 0;
  }

  if (HEX_PATTERN.test(digits)) {
    return Number.parseInt(sign + digits, 16);
  }

  const num = Number.parseInt(sign + digits, 10);
  return Number.isNaN(num) ? 0 : num;
}

export function decodeTemperature(chars) {
  const value = normalizeCompact(chars);

  if (value.length === 0) {
    return 0;
  }

  const signMatch = value.match(/^[+-]/);
  const sign = signMatch ? signMatch[0] : "";
  const digits = sign ? value.slice(1) : value;

  if (/^0+$/.test(digits)) {
    return 0;
  }

  if (HEX_PATTERN.test(digits)) {
    return Number.parseInt(sign + digits, 16) / 10;
  }

  const num = Number.parseInt(sign + digits, 10);
  if (Number.isNaN(num)) {
    return 0;
  }

  return num / 10;
}

export function decodeStatusFlag(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return isBlankField(value) ? 0 : value;
}

export function decodeReserved(chars) {
  const value = normalizeCompact(chars).toUpperCase();

  return value.length === 0 || /^0+$/.test(value) ? 0 : value;
}

function normalizeCompact(chars) {
  return normalizeField(chars).replace(/\s/g, "");
}

function formatTimestampParts(year, month, day, hour, minute, second) {
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}