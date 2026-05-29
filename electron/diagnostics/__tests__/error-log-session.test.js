import { EventEmitter, once } from "node:events";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ODU_FIRST_RECORD,
  REQUEST_FRAMES,
  ZERO_ODU_RECORD,
} from "../../../core/error-log-protocol/fixtures/protocolFixtures.js";
import { crc16Modbus } from "../../../core/error-log-protocol/crc16Modbus.js";
import { formatCrc } from "../../../core/error-log-protocol/frameParser.js";
import {
  RECORDS_PER_FRAME,
  RESPONSE_FRAME_LENGTH_HEX_WIDTH,
  UNIT_ODU,
} from "../../../core/error-log-protocol/protocolConstants.js";
import {
  ERROR_LOG_SESSION_ERRORS,
  ErrorLogSession,
} from "../error-log-session.js";

describe("ErrorLogSession", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("downloads ten ODU pages sequentially and emits complete", async () => {
    const serialManager = new MockSerialManager();
    const session = new ErrorLogSession(serialManager, {
      systemId: 1,
      unitType: UNIT_ODU,
      timeoutMs: 500,
    });
    const completedPages = [];
    const records = [];

    session.on("page-complete", (payload) => completedPages.push(payload));
    session.on("record", (payload) => records.push(payload.record));

    const completePromise = once(session, "complete");

    await session.start();

    for (let page = 0; page < 10; page += 1) {
      expect(serialManager.sent).toHaveLength(page + 1);
      expect(serialManager.lastSent.metadata).toMatchObject({ page });
      expect(serialManager.lastSent.frameAscii).toBe(REQUEST_FRAMES[page]);

      serialManager.emitData(buildOduUploadFrame(page));
      await settlePromises();
    }

    const [complete] = await completePromise;

    expect(completedPages).toHaveLength(10);
    expect(records).toHaveLength(100);
    expect(complete).toMatchObject({
      systemId: 1,
      unitType: UNIT_ODU,
      totalRecords: 100,
    });
    expect(session.getStatus().state).toBe("idle");
  });

  it("emits TIMEOUT and returns to idle when no response arrives", async () => {
    vi.useFakeTimers();

    const serialManager = new MockSerialManager();
    const session = new ErrorLogSession(serialManager, {
      systemId: 1,
      unitType: UNIT_ODU,
      timeoutMs: 100,
    });
    const errorPromise = once(session, "error");

    await session.start();
    vi.advanceTimersByTime(100);

    const [error] = await errorPromise;

    expect(error).toMatchObject({
      reason: ERROR_LOG_SESSION_ERRORS.TIMEOUT,
      page: 0,
    });
    expect(session.getStatus().state).toBe("idle");
  });

  it("emits cancelled and ignores later serial data", async () => {
    const serialManager = new MockSerialManager();
    const session = new ErrorLogSession(serialManager, {
      systemId: 1,
      unitType: UNIT_ODU,
    });
    const pageComplete = vi.fn();
    const cancelledPromise = once(session, "cancelled");

    session.on("page-complete", pageComplete);

    await session.start();
    const activeRequestId = serialManager.lastSent.requestId;

    session.cancel();
    const [cancelled] = await cancelledPromise;

    serialManager.emitData(buildOduUploadFrame(0), activeRequestId);
    await settlePromises();

    expect(cancelled).toMatchObject({ page: 0, systemId: 1, unitType: UNIT_ODU });
    expect(pageComplete).not.toHaveBeenCalled();
    expect(session.getStatus().state).toBe("idle");
    expect(serialManager.cancelledRequests).toBe(1);
  });

  it("emits CRC_FAIL and decodes no records for an invalid frame", async () => {
    const serialManager = new MockSerialManager();
    const session = new ErrorLogSession(serialManager, {
      systemId: 1,
      unitType: UNIT_ODU,
    });
    const pageComplete = vi.fn();
    const record = vi.fn();
    const errorPromise = once(session, "error");

    session.on("page-complete", pageComplete);
    session.on("record", record);

    await session.start();
    serialManager.emitData(buildOduUploadFrame(0).replace(/....#$/, "0000#"));

    const [error] = await errorPromise;

    expect(error).toMatchObject({
      reason: ERROR_LOG_SESSION_ERRORS.CRC_FAIL,
      page: 0,
    });
    expect(pageComplete).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
    expect(session.getStatus().state).toBe("idle");
  });

  it("ignores echoed request frames while waiting for the upload frame", async () => {
    const serialManager = new MockSerialManager();
    const session = new ErrorLogSession(serialManager, {
      systemId: 1,
      unitType: UNIT_ODU,
    });
    const pageComplete = vi.fn();

    session.on("page-complete", pageComplete);

    await session.start();
    serialManager.emit("data", {
      requestId: serialManager.lastSent.requestId,
      rawHex: asciiToSpacedHex(REQUEST_FRAMES[0]),
      rawAscii: REQUEST_FRAMES[0],
    });
    await settlePromises();

    expect(pageComplete).not.toHaveBeenCalled();
    expect(session.getStatus()).toMatchObject({ active: true, page: 0 });

    serialManager.emitData(buildOduUploadFrame(0));
    await settlePromises();

    expect(pageComplete).toHaveBeenCalledOnce();
  });
});

class MockSerialManager extends EventEmitter {
  constructor() {
    super();
    this.sent = [];
    this.cancelledRequests = 0;
    this.pendingTimers = new Map();
  }

  get lastSent() {
    return this.sent.at(-1);
  }

  getStatus() {
    return {
      connected: true,
      busy: this.pendingTimers.size > 0,
      frameMode: "elProtocol",
    };
  }

  async sendAsciiFrame(payload) {
    this.sent.push(payload);

    const timer = setTimeout(() => {
      this.pendingTimers.delete(payload.requestId);
      this.emit("timeout", {
        requestId: payload.requestId,
        timeoutMs: payload.timeoutMs,
        metadata: payload.metadata,
      });
    }, payload.timeoutMs);

    this.pendingTimers.set(payload.requestId, timer);

    return { requestId: payload.requestId };
  }

  cancelPendingRequest() {
    this.cancelledRequests += 1;

    for (const timer of this.pendingTimers.values()) {
      clearTimeout(timer);
    }

    this.pendingTimers.clear();
  }

  emitData(frameStr, requestId = this.lastSent?.requestId) {
    const timer = this.pendingTimers.get(requestId);

    if (timer) {
      clearTimeout(timer);
      this.pendingTimers.delete(requestId);
    }

    this.emit("data", {
      requestId,
      rawHex: asciiToSpacedHex(frameStr),
      rawAscii: frameStr,
    });
  }
}

function buildOduUploadFrame(page) {
  const body = `010${page}${ODU_FIRST_RECORD}${ZERO_ODU_RECORD.repeat(
    RECORDS_PER_FRAME - 1,
  )}`;
  const frameLength = 3 + RESPONSE_FRAME_LENGTH_HEX_WIDTH + body.length;
  const frameWithoutCrc = `*EL${frameLength.toString(16).toUpperCase()}${body}`;

  return `${frameWithoutCrc}${formatCrc(crc16Modbus(frameWithoutCrc))}#`;
}

function asciiToSpacedHex(value) {
  const hex = Buffer.from(value, "ascii").toString("hex").toUpperCase();

  return hex.match(/.{1,2}/g)?.join(" ") ?? "";
}

async function settlePromises() {
  await Promise.resolve();
  await Promise.resolve();
}
