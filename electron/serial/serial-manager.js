import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import { SerialPort } from "serialport";
import {
  bufferToHex,
  hexToBuffer,
  isValidHexFrame,
  resolveFrameOptions,
  splitBufferedFrames,
} from "./frame-codec.js";

const DEFAULT_SERIAL_OPTIONS = {
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  rtscts: false,
  xon: false,
  xoff: false,
  xany: false,
  autoOpen: false,
};

const SERIAL_OPTION_KEYS = new Set([
  "baudRate",
  "dataBits",
  "stopBits",
  "parity",
  "rtscts",
  "xon",
  "xoff",
  "xany",
]);

export class SerialManager extends EventEmitter {
  constructor() {
    super();
    this.port = null;
    this.portPath = null;
    this.pendingRequest = null;
    this.rxBuffer = Buffer.alloc(0);
    this.rxFlushTimer = null;
    this.portPollTimer = null;
    this.lastPortSignature = "";
    this.frameOptions = resolveFrameOptions();
    this.isManualDisconnect = false;
  }

  async listPorts() {
    const ports = await SerialPort.list();

    return ports.map((port) => ({
      path: port.path,
      manufacturer: port.manufacturer || "",
      serialNumber: port.serialNumber || "",
      vendorId: port.vendorId || "",
      productId: port.productId || "",
      pnpId: port.pnpId || "",
      friendlyName: port.friendlyName || port.manufacturer || port.path,
    }));
  }

  getStatus() {
    return {
      connected: Boolean(this.port?.isOpen),
      port: this.portPath,
      busy: Boolean(this.pendingRequest),
      frameMode: this.frameOptions.mode,
    };
  }

  async connect({ path, options = {}, frameOptions = {} } = {}) {
    const portPath = String(path || "").trim();

    if (!portPath) {
      throw new Error("Select a COM port before connecting.");
    }

    if (this.port?.isOpen && this.portPath === portPath) {
      return this.getStatus();
    }

    if (this.port?.isOpen) {
      await this.disconnect();
    }

    this.frameOptions = resolveFrameOptions(frameOptions);
    this.resetReceiveBuffer();

    const port = new SerialPort({
      ...DEFAULT_SERIAL_OPTIONS,
      ...sanitizeSerialOptions(options),
      path: portPath,
      autoOpen: false,
    });

    this.port = port;
    this.portPath = portPath;

    port.on("data", (chunk) => this.handleData(chunk));
    port.on("error", (error) => this.handlePortError(error));
    port.on("close", () => this.handleClose());

    try {
      await new Promise((resolve, reject) => {
        port.open((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    } catch (error) {
      port.removeAllListeners();
      this.port = null;
      this.portPath = null;
      throw error;
    }

    this.emit("status", {
      connected: true,
      port: this.portPath,
      message: `Connected to ${this.portPath}`,
    });

    return this.getStatus();
  }

  async disconnect() {
    this.clearPendingRequest("Disconnected before response was received.");
    this.resetReceiveBuffer();

    if (!this.port) {
      this.portPath = null;
      this.emit("status", {
        connected: false,
        port: null,
        message: "Disconnected",
      });
      return this.getStatus();
    }

    const currentPort = this.port;
    this.isManualDisconnect = true;

    try {
      if (currentPort.isOpen) {
        await new Promise((resolve, reject) => {
          currentPort.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        });
      }
    } finally {
      currentPort.removeAllListeners();
      this.port = null;
      this.portPath = null;
      this.isManualDisconnect = false;
    }

    this.emit("status", {
      connected: false,
      port: null,
      message: "Disconnected",
    });

    return this.getStatus();
  }

  async sendFrame({ requestId = randomUUID(), frameHex, timeoutMs = 2000, metadata = {} } = {}) {
    if (!this.port?.isOpen) {
      throw new Error("COM port is not connected.");
    }

    if (this.pendingRequest) {
      throw new Error("A request is already waiting for a response.");
    }

    if (!isValidHexFrame(frameHex)) {
      throw new Error("Invalid HEX request frame.");
    }

    const normalizedTimeoutMs = normalizeTimeout(timeoutMs);
    const buffer = hexToBuffer(frameHex);

    this.pendingRequest = {
      requestId,
      metadata,
      timer: null,
      startedAt: Date.now(),
      timeoutMs: normalizedTimeoutMs,
    };

    try {
      await new Promise((resolve, reject) => {
        this.port.write(buffer, (writeError) => {
          if (writeError) {
            reject(writeError);
            return;
          }

          this.port.drain((drainError) => {
            if (drainError) {
              reject(drainError);
              return;
            }

            resolve();
          });
        });
      });
    } catch (error) {
      this.clearPendingRequest(`Write failed: ${error.message}`);
      throw error;
    }

    this.emit("sent", {
      timestamp: new Date().toISOString(),
      requestId,
      rawHex: bufferToHex(buffer),
      direction: "tx",
      port: this.portPath,
      metadata,
    });

    if (this.pendingRequest?.requestId === requestId) {
      this.pendingRequest.timer = setTimeout(() => {
        this.pendingRequest = null;
        this.emit("timeout", {
          timestamp: new Date().toISOString(),
          requestId,
          timeoutMs: normalizedTimeoutMs,
          port: this.portPath,
          metadata,
        });
      }, normalizedTimeoutMs);
    }

    return { requestId };
  }

  startPortPolling(intervalMs = 2500) {
    if (this.portPollTimer) {
      return;
    }

    this.pollPorts();
    this.portPollTimer = setInterval(() => {
      this.pollPorts();
    }, intervalMs);
  }

  stopPortPolling() {
    if (this.portPollTimer) {
      clearInterval(this.portPollTimer);
      this.portPollTimer = null;
    }
  }

  dispose() {
    this.stopPortPolling();
    this.resetReceiveBuffer();
    this.disconnect().catch((error) => {
      this.emitSerialError("DISCONNECT_FAILED", error.message);
    });
  }

  async pollPorts() {
    try {
      const ports = await this.listPorts();
      const signature = ports
        .map((port) => `${port.path}|${port.vendorId}|${port.productId}|${port.serialNumber}`)
        .sort()
        .join("\n");

      if (signature !== this.lastPortSignature) {
        this.lastPortSignature = signature;
        this.emit("ports-changed", { ports });
      }
    } catch (error) {
      this.emitSerialError("PORT_LIST_FAILED", error.message);
    }
  }

  handleData(chunk) {
    const data = Buffer.from(chunk);
    this.rxBuffer = Buffer.concat([this.rxBuffer, data]);

    if (this.frameOptions.mode === "interByteTimeout") {
      this.scheduleIdleFlush();
      return;
    }

    const { frames, remainder } = splitBufferedFrames(this.rxBuffer, this.frameOptions);
    this.rxBuffer = remainder;

    for (const frame of frames) {
      this.emitResponseFrame(frame);
    }
  }

  scheduleIdleFlush() {
    this.clearRxFlushTimer();

    this.rxFlushTimer = setTimeout(() => {
      if (!this.rxBuffer.length) {
        return;
      }

      const frame = this.rxBuffer;
      this.rxBuffer = Buffer.alloc(0);
      this.emitResponseFrame(frame);
    }, this.frameOptions.responseIdleMs);
  }

  emitResponseFrame(frame) {
    const pending = this.pendingRequest;

    if (pending?.timer) {
      clearTimeout(pending.timer);
    }

    this.pendingRequest = null;

    this.emit("data", {
      timestamp: new Date().toISOString(),
      requestId: pending?.requestId ?? null,
      rawHex: bufferToHex(frame),
      direction: "rx",
      port: this.portPath,
      metadata: pending?.metadata ?? {},
    });
  }

  handlePortError(error) {
    this.emitSerialError(error.code || "SERIAL_ERROR", error.message);
  }

  handleClose() {
    this.clearPendingRequest("Serial port closed before response was received.");
    this.resetReceiveBuffer();

    const closedPort = this.portPath;
    this.port = null;
    this.portPath = null;

    if (!this.isManualDisconnect) {
      this.emit("status", {
        connected: false,
        port: null,
        message: closedPort ? `${closedPort} disconnected.` : "Serial port closed.",
      });
    }
  }

  clearPendingRequest(message) {
    if (!this.pendingRequest) {
      return;
    }

    const pending = this.pendingRequest;

    if (pending.timer) {
      clearTimeout(pending.timer);
    }

    this.pendingRequest = null;
    this.emitSerialError("REQUEST_CANCELLED", `${message} Request: ${pending.requestId}`);
  }

  resetReceiveBuffer() {
    this.clearRxFlushTimer();
    this.rxBuffer = Buffer.alloc(0);
  }

  clearRxFlushTimer() {
    if (this.rxFlushTimer) {
      clearTimeout(this.rxFlushTimer);
      this.rxFlushTimer = null;
    }
  }

  emitSerialError(code, message) {
    this.emit("serial-error", {
      timestamp: new Date().toISOString(),
      code,
      message,
      port: this.portPath,
    });
  }
}

function sanitizeSerialOptions(options = {}) {
  const sanitized = {};

  for (const key of SERIAL_OPTION_KEYS) {
    if (options[key] !== undefined) {
      sanitized[key] = options[key];
    }
  }

  return sanitized;
}

function normalizeTimeout(timeoutMs) {
  const value = Number(timeoutMs);

  if (!Number.isFinite(value)) {
    return 2000;
  }

  return Math.max(100, value);
}
