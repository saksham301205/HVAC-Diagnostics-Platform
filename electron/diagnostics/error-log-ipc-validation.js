import {
  MAX_SYSTEM_ID,
  UNIT_IDU,
  UNIT_ODU,
} from "../../core/error-log-protocol/protocolConstants.js";
import { DEFAULT_ERROR_LOG_TIMEOUT_MS } from "./error-log-session.js";

const MIN_TIMEOUT_MS = 1000;
const MAX_TIMEOUT_MS = 30_000;

export function validateStartPayload(payload) {
  const systemId = payload?.systemId;
  const unitType = payload?.unitType;
  const rawTimeoutMs = payload?.timeoutMs;

  if (!Number.isInteger(systemId) || systemId < 1 || systemId > MAX_SYSTEM_ID) {
    return { error: "Invalid systemId" };
  }

  if (unitType !== UNIT_ODU && unitType !== UNIT_IDU) {
    return { error: "Invalid unitType" };
  }

  let timeoutMs = DEFAULT_ERROR_LOG_TIMEOUT_MS;

  if (rawTimeoutMs !== undefined) {
    if (!Number.isInteger(rawTimeoutMs) || rawTimeoutMs < MIN_TIMEOUT_MS || rawTimeoutMs > MAX_TIMEOUT_MS) {
      return {
        error: `Invalid timeoutMs — must be an integer between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}.`,
      };
    }

    timeoutMs = rawTimeoutMs;
  }

  return {
    systemId,
    unitType,
    timeoutMs,
  };
}
