export const ERROR_CODES = {
  'C4': { label: 'High Pressure Protection', severity: 'error', note: null },
  'C7': { label: 'Low Pressure Protection', severity: 'error', note: null },
  'C8': { label: 'Discharge Temperature High', severity: 'warning', note: null },
  'C3': { label: 'Compressor Overcurrent', severity: 'error', note: null },
  'C6': { label: 'Fan Motor Fault', severity: 'warning', note: null },
  'F1': { label: 'Communication Fault', severity: 'error', note: null },
};

export function resolveErrorCode(code) {
  if (!code) {
    return { label: 'Unknown', severity: 'unknown', note: null };
  }
  return ERROR_CODES[code] ?? { label: 'Unknown', severity: 'unknown', note: null };
}
