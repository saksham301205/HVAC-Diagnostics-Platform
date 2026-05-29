import { expect, test, describe } from 'vitest';
import { resolveErrorCode } from '../errorCodes.js';

describe('errorCodes', () => {
  test('resolves known error code', () => {
    const res = resolveErrorCode('C4');
    expect(res).toEqual({ label: 'High Pressure Protection', severity: 'error', note: null });
  });

  test('resolves unknown error code softly', () => {
    const res = resolveErrorCode('ZZ');
    expect(res).toEqual({ label: 'Unknown', severity: 'unknown', note: null });
  });

  test('handles null/undefined gracefully', () => {
    expect(resolveErrorCode(null)).toEqual({ label: 'Unknown', severity: 'unknown', note: null });
    expect(resolveErrorCode(undefined)).toEqual({ label: 'Unknown', severity: 'unknown', note: null });
    expect(resolveErrorCode('')).toEqual({ label: 'Unknown', severity: 'unknown', note: null });
  });
});
