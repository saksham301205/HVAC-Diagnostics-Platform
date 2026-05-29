import { ipcMain } from "electron";
import {
  validateConnectPayload,
  validateSendFramePayload,
} from "./serial-ipc-validation.js";
import { SerialManager } from "./serial-manager.js";

const INVOKE_CHANNELS = [
  "serial:list-ports",
  "serial:connect",
  "serial:disconnect",
  "serial:send-frame",
  "serial:get-status",
];

export function registerSerialIpc(mainWindow) {
  const serialManager = new SerialManager();

  const sendToRenderer = (channel, payload) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, payload);
    }
  };

  serialManager.on("status", (payload) => sendToRenderer("serial:status", payload));
  serialManager.on("sent", (payload) => sendToRenderer("serial:sent", payload));
  serialManager.on("data", (payload) => sendToRenderer("serial:data", payload));
  serialManager.on("timeout", (payload) => sendToRenderer("serial:timeout", payload));
  serialManager.on("serial-error", (payload) => sendToRenderer("serial:error", payload));
  serialManager.on("ports-changed", (payload) => sendToRenderer("serial:ports-changed", payload));

  ipcMain.handle("serial:list-ports", async () => {
    try {
      return { ok: true, ports: await serialManager.listPorts() };
    } catch (error) {
      return { ok: false, ports: [], error: error.message };
    }
  });

  ipcMain.handle("serial:connect", async (_event, config) => {
    const validationError = validateConnectPayload(config);

    if (validationError) {
      return { ok: false, error: validationError };
    }

    try {
      return { ok: true, status: await serialManager.connect(config) };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle("serial:disconnect", async () => {
    try {
      return { ok: true, status: await serialManager.disconnect() };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle("serial:send-frame", async (_event, payload) => {
    const validationError = validateSendFramePayload(payload);

    if (validationError) {
      return { ok: false, error: validationError };
    }

    try {
      return { ok: true, ...(await serialManager.sendFrame(payload)) };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle("serial:get-status", async () => ({
    ok: true,
    status: serialManager.getStatus(),
  }));

  serialManager.startPortPolling();

  return {
    serialManager,
    dispose() {
      for (const channel of INVOKE_CHANNELS) {
        ipcMain.removeHandler(channel);
      }

      serialManager.dispose();
    },
  };
}
