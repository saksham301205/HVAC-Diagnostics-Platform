import { EventEmitter } from "node:events";

import { parseFrame } from "../../core/error-log-protocol/frameParser.js";
import { decodeIduRecord } from "../../core/error-log-protocol/iduRecordDecoder.js";
import { decodeOduRecord } from "../../core/error-log-protocol/oduRecordDecoder.js";
import {
  IDU_RECORD_LENGTH,
  ODU_RECORD_LENGTH,
  RECORDS_PER_FRAME,
  UNIT_ODU,
} from "../../core/error-log-protocol/protocolConstants.js";
import { buildRequestFrame } from "../../core/error-log-protocol/requestBuilder.js";

export const ERROR_LOG_PAGE_COUNT = 10;
export const DEFAULT_ERROR_LOG_TIMEOUT_MS = 2000;

export const ERROR_LOG_SESSION_STATES = {
  IDLE: "idle",
  STARTING: "starting",
  COMPLETE: "complete",
  FAILED: "failed",
  CANCELLED: "cancelled",
};

export const ERROR_LOG_SESSION_ERRORS = {
  TIMEOUT: "TIMEOUT",
  CRC_FAIL: "CRC_FAIL",
  FRAME_PARSE_ERROR: "FRAME_PARSE_ERROR",
  UNEXPECTED_FRAME: "UNEXPECTED_FRAME",
  RECORD_COUNT_MISMATCH: "RECORD_COUNT_MISMATCH",
  SEND_FAILED: "SEND_FAILED",
  SERIAL_ERROR: "SERIAL_ERROR",
};

export class ErrorLogSession extends EventEmitter {
  constructor(serialManager, {
    systemId,
    unitType,
    timeoutMs = DEFAULT_ERROR_LOG_TIMEOUT_MS,
    pageCount = ERROR_LOG_PAGE_COUNT,
  } = {}) {
    super();
    this.serialManager = serialManager;
    this.systemId = systemId;
    this.unitType = unitType;
    this.timeoutMs = normalizeTimeout(timeoutMs);
    this.pageCount = pageCount;
    this.state = ERROR_LOG_SESSION_STATES.IDLE;
    this.currentPage = null;
    this.currentRequestId = null;
    this.totalRecords = 0;
    this.records = [];
    this.isActive = false;

    this.handleSerialData = this.handleSerialData.bind(this);
    this.handleSerialTimeout = this.handleSerialTimeout.bind(this);
    this.handleSerialError = this.handleSerialError.bind(this);

    this.on("error", () => {});
  }

  async start() {
    if (this.isActive) {
      throw new Error("Error log session is already running.");
    }

    const serialStatus = this.serialManager.getStatus?.();

    if (serialStatus && !serialStatus.connected) {
      throw new Error("COM port is not connected.");
    }

    this.state = ERROR_LOG_SESSION_STATES.STARTING;
    this.currentPage = null;
    this.currentRequestId = null;
    this.totalRecords = 0;
    this.records = [];
    this.isActive = true;
    this.attachSerialListeners();

    try {
      await this.sendPageRequest(0);
    } catch (error) {
      this.fail(ERROR_LOG_SESSION_ERRORS.SEND_FAILED, this.currentPage ?? 0, error.message);
      throw error;
    }

    return this.getStatus();
  }

  cancel() {
    if (!this.isActive) {
      return this.getStatus();
    }

    const payload = {
      timestamp: new Date().toISOString(),
      systemId: this.systemId,
      unitType: this.unitType,
      page: this.currentPage,
      state: ERROR_LOG_SESSION_STATES.CANCELLED,
    };

    this.state = ERROR_LOG_SESSION_STATES.CANCELLED;
    this.cleanup({ cancelPendingRequest: true });
    this.emit("cancelled", payload);
    this.state = ERROR_LOG_SESSION_STATES.IDLE;
    this.currentPage = null;

    return this.getStatus();
  }

  dispose() {
    this.cleanup({ cancelPendingRequest: false });
    this.state = ERROR_LOG_SESSION_STATES.IDLE;
    this.currentPage = null;
  }

  getStatus() {
    return {
      state: this.state,
      active: this.isActive,
      systemId: this.systemId,
      unitType: this.unitType,
      page: this.currentPage,
      totalRecords: this.totalRecords,
      timeoutMs: this.timeoutMs,
    };
  }

  async sendPageRequest(page) {
    if (!this.isActive) {
      return;
    }

    const requestFrame = buildRequestFrame(this.systemId, this.unitType, page);
    const requestId = buildRequestId(this.systemId, this.unitType, page);

    this.currentPage = page;
    this.currentRequestId = requestId;
    this.state = `page-${page}`;

    const debugMsg = [
      `Sending page ${page} request`,
      `systemId=${this.systemId}`,
      `unitType=0x${this.unitType.toString(16).toUpperCase().padStart(2, "0")}`,
      `requestId=${requestId}`,
      `timeoutMs=${this.timeoutMs}`,
      `frame(ASCII)=${requestFrame}`,
      `frame(HEX)=${Buffer.from(requestFrame, "ascii").toString("hex").toUpperCase().match(/.{2}/g).join(" ")}`,
    ].join(" | ");

    this.emit("debug-log", debugMsg);

    await this.serialManager.sendAsciiFrame({
      requestId,
      frameAscii: requestFrame,
      timeoutMs: this.timeoutMs,
      metadata: {
        diagnostic: "error-log",
        systemId: this.systemId,
        unitType: this.unitType,
        page,
      },
    });
  }

  handleSerialData(payload = {}) {
    if (!this.isActive) {
      return;
    }

    const requestIdMatch = this.isCurrentRequest(payload.requestId);
    if (!requestIdMatch) {
      return;
    }

    const frameStr = payload.rawAscii ?? rawHexToAscii(payload.rawHex);

    const parsed = parseFrame(frameStr);

    if (parsed.error) {
      const msg = `Frame parse failed | reason=${parsed.reason} | page=${this.currentPage}`;
      this.emit("debug-log", msg);
      this.fail(ERROR_LOG_SESSION_ERRORS.FRAME_PARSE_ERROR, this.currentPage, parsed.reason);
      return;
    }

    const parseDebug = [
      `Frame parsed OK`,
      `sysId=${parsed.systemId}`,
      `unitType=0x${parsed.unitType?.toString(16).toUpperCase().padStart(2, "0") ?? "??"}`,
      `page=${parsed.pageNumber}`,
      `isRequest=${parsed.isRequest}`,
      `isUpload=${parsed.isUpload}`,
      `crcValid=${parsed.crcValid}`,
      `crcDeclared=${parsed.crcDeclared}`,
      `crcComputed=${parsed.crcComputed.toString(16).toUpperCase().padStart(4, "0")}`,
      `records=${parsed.recordCount}`,
      `lengthValid=${parsed.lengthValid}`,
    ].join(" | ");
    this.emit("debug-log", parseDebug);

    if (!parsed.crcValid) {
      const msg = `CRC mismatch | declared=${parsed.crcDeclared} computed=${parsed.crcComputed.toString(16).toUpperCase().padStart(4, "0")} | page=${this.currentPage}`;
      this.emit("debug-log", msg);
      this.fail(ERROR_LOG_SESSION_ERRORS.CRC_FAIL, this.currentPage, "Response CRC failed.");
      return;
    }

    if (this.isExpectedRequestEcho(parsed)) {
      const msg = `Echo frame detected and ignored | page=${parsed.pageNumber}`;
      this.emit("debug-log", msg);
      return;
    }

    if (!this.isExpectedUpload(parsed)) {
      const msg = [
        `Unexpected frame — field mismatch`,
        `expectedSysId=${this.systemId} gotSysId=${parsed.systemId}`,
        `expectedUnitType=0x${this.unitType.toString(16).toUpperCase().padStart(2, "0")} gotUnitType=0x${parsed.unitType?.toString(16).toUpperCase().padStart(2, "0") ?? "??"}`,
        `expectedPage=${this.currentPage} gotPage=${parsed.pageNumber}`,
        `isUpload=${parsed.isUpload}`,
      ].join(" | ");
      this.emit("debug-log", msg);
      this.fail(
        ERROR_LOG_SESSION_ERRORS.UNEXPECTED_FRAME,
        this.currentPage,
        "Response did not match the requested system, unit type, or page.",
      );
      return;
    }

    if (parsed.recordCount !== RECORDS_PER_FRAME) {
      const msg = `Record count mismatch | expected=${RECORDS_PER_FRAME} got=${parsed.recordCount} | page=${this.currentPage}`;
      this.emit("debug-log", msg);
      this.fail(
        ERROR_LOG_SESSION_ERRORS.RECORD_COUNT_MISMATCH,
        this.currentPage,
        `Expected ${RECORDS_PER_FRAME} records, received ${parsed.recordCount}.`,
      );
      return;
    }

    const records = decodeRecords(parsed.recordPayload, this.unitType);
    this.records.push(...records);
    this.totalRecords = this.records.length;

    const pageCompleteMsg = `Page ${parsed.pageNumber} complete | records=${records.length} | totalRecords=${this.totalRecords}`;
    this.emit("debug-log", pageCompleteMsg);

    for (const record of records) {
      this.emit("record", {
        timestamp: new Date().toISOString(),
        page: parsed.pageNumber,
        systemId: this.systemId,
        unitType: this.unitType,
        record,
      });
    }

    this.emit("page-complete", {
      timestamp: new Date().toISOString(),
      page: parsed.pageNumber,
      systemId: this.systemId,
      unitType: this.unitType,
      records,
    });

    if (parsed.pageNumber >= this.pageCount - 1) {
      this.complete();
      return;
    }

    this.sendPageRequest(parsed.pageNumber + 1).catch((error) => {
      this.fail(ERROR_LOG_SESSION_ERRORS.SEND_FAILED, parsed.pageNumber + 1, error.message);
    });
  }

  handleSerialTimeout(payload = {}) {
    if (!this.isActive) {
      return;
    }

    if (!this.isCurrentRequest(payload.requestId)) {
      return;
    }

    const msg = `Timeout on page ${this.currentPage} | requestId=${payload.requestId} | timeoutMs=${payload.timeoutMs ?? this.timeoutMs}`;
    this.emit("debug-log", `TIMEOUT: ${msg}`);

    this.fail(
      ERROR_LOG_SESSION_ERRORS.TIMEOUT,
      this.currentPage,
      `No response received within ${payload.timeoutMs ?? this.timeoutMs}ms.`,
    );
  }

  handleSerialError(payload = {}) {
    if (!this.isActive) {
      return;
    }

    this.fail(
      ERROR_LOG_SESSION_ERRORS.SERIAL_ERROR,
      this.currentPage,
      payload.message || payload.code || "Serial error.",
    );
  }

  isCurrentRequest(requestId) {
    // If no request is currently tracked, accept any incoming frame.
    if (!this.currentRequestId) {
      return true;
    }

    // If a requestId is present on the frame, it must match exactly.
    // Frames arriving with no requestId (e.g. after a timeout cleared
    // pendingRequest in SerialManager) are rejected to prevent stale
    // data from passing the guard.
    if (!requestId) {
      return false;
    }

    return requestId === this.currentRequestId;
  }

  isExpectedUpload(parsed) {
    return (
      parsed.isUpload &&
      parsed.systemId === this.systemId &&
      parsed.unitType === this.unitType &&
      parsed.pageNumber === this.currentPage
    );
  }

  isExpectedRequestEcho(parsed) {
    return (
      parsed.isRequest &&
      parsed.systemId === this.systemId &&
      parsed.unitType === this.unitType &&
      parsed.pageNumber === this.currentPage
    );
  }

  complete() {
    if (!this.isActive) {
      return;
    }

    const payload = {
      timestamp: new Date().toISOString(),
      systemId: this.systemId,
      unitType: this.unitType,
      totalRecords: this.totalRecords,
      records: this.records,
      state: ERROR_LOG_SESSION_STATES.COMPLETE,
    };

    this.state = ERROR_LOG_SESSION_STATES.COMPLETE;
    this.emit("complete", payload);
    this.cleanup({ cancelPendingRequest: false });
    this.state = ERROR_LOG_SESSION_STATES.IDLE;
    this.currentPage = null;
  }

  fail(reason, page, message) {
    if (!this.isActive) {
      return;
    }

    const payload = {
      timestamp: new Date().toISOString(),
      reason,
      message,
      page,
      systemId: this.systemId,
      unitType: this.unitType,
      state: ERROR_LOG_SESSION_STATES.FAILED,
    };

    this.state = ERROR_LOG_SESSION_STATES.FAILED;
    this.emit("error", payload);
    this.cleanup({ cancelPendingRequest: false });
    this.state = ERROR_LOG_SESSION_STATES.IDLE;
    this.currentPage = null;
  }

  attachSerialListeners() {
    this.serialManager.on("data", this.handleSerialData);
    this.serialManager.on("timeout", this.handleSerialTimeout);
    this.serialManager.on("serial-error", this.handleSerialError);
  }

  cleanup({ cancelPendingRequest = false } = {}) {
    if (this.serialManager.off) {
      this.serialManager.off("data", this.handleSerialData);
      this.serialManager.off("timeout", this.handleSerialTimeout);
      this.serialManager.off("serial-error", this.handleSerialError);
    } else {
      this.serialManager.removeListener("data", this.handleSerialData);
      this.serialManager.removeListener("timeout", this.handleSerialTimeout);
      this.serialManager.removeListener("serial-error", this.handleSerialError);
    }

    if (cancelPendingRequest && this.serialManager.cancelPendingRequest) {
      this.serialManager.cancelPendingRequest("Diagnostic session cancelled.", {
        emitError: false,
      });
    }

    this.currentRequestId = null;
    this.isActive = false;
  }
}

function decodeRecords(recordPayload, unitType) {
  const recordLength = unitType === UNIT_ODU ? ODU_RECORD_LENGTH : IDU_RECORD_LENGTH;
  const decoder = unitType === UNIT_ODU ? decodeOduRecord : decodeIduRecord;
  const records = [];

  for (let offset = 0; offset < recordPayload.length; offset += recordLength) {
    const recordStr = recordPayload.slice(offset, offset + recordLength);
    records.push(decoder(recordStr, records.length));
  }

  return records;
}

function rawHexToAscii(rawHex) {
  return Buffer.from(String(rawHex ?? "").replace(/\s/g, ""), "hex").toString("ascii");
}

function buildRequestId(systemId, unitType, page) {
  return `error-log-${systemId}-${unitType}-${page}-${Date.now()}`;
}

function normalizeTimeout(timeoutMs) {
  const value = Number(timeoutMs);

  if (!Number.isFinite(value)) {
    return DEFAULT_ERROR_LOG_TIMEOUT_MS;
  }

  return Math.max(100, value);
}
