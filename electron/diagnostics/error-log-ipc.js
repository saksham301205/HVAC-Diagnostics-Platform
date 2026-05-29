import fs from "node:fs/promises";
import { app, dialog, ipcMain } from "electron";

import {
  ErrorLogSession,
  ERROR_LOG_SESSION_STATES,
} from "./error-log-session.js";
import { validateStartPayload } from "./error-log-ipc-validation.js";
import {
  createSessionWriter,
} from "./diagnostic-log-writer.js";
import { exportSessionToExcel } from "./excel-exporter.js";

const INVOKE_CHANNELS = [
  "diagnostics:error-log:start",
  "diagnostics:error-log:cancel",
  "diagnostics:error-log:status",
  "diagnostics:error-log:export",
];

export function registerErrorLogIpc(mainWindow, serialManager) {
  let activeSession = null;
  let activeWriter = null;
  let lastCompletedSessionPath = null;

  const sendToRenderer = (channel, payload) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, payload);
    }
  };

  const clearActiveSession = (session) => {
    if (activeSession === session) {
      activeSession = null;
    }
  };

  // Feed raw serial frames to the writer during a session.
  const handleSerialSent = (payload) => {
    if (activeWriter && payload?.metadata?.diagnostic === "error-log") {
      activeWriter.appendRawFrame({ ...payload, direction: "tx" });
    }
  };

  const handleSerialData = (payload) => {
    if (activeWriter && payload?.metadata?.diagnostic === "error-log") {
      activeWriter.appendRawFrame({ ...payload, direction: "rx" });
    }
  };

  serialManager.on("sent", handleSerialSent);
  serialManager.on("data", handleSerialData);

  const attachSessionEvents = (session, writer) => {
    session.on("page-complete", (payload) => {
      sendToRenderer("diagnostics:error-log:page-complete", payload);
    });

    session.on("error", (payload) => {
      sendToRenderer("diagnostics:error-log:error", payload);
      activeWriter = null;
      clearActiveSession(session);
    });

    session.on("complete", async (payload) => {
      sendToRenderer("diagnostics:error-log:complete", payload);

      if (writer) {
        await writer.writeRecords(payload.records ?? []);
        lastCompletedSessionPath = writer.getSessionPath();
      }

      activeWriter = null;
      clearActiveSession(session);
    });

    session.on("cancelled", (payload) => {
      sendToRenderer("diagnostics:error-log:cancelled", payload);
      activeWriter = null;
      clearActiveSession(session);
    });

    session.on("debug-log", (message) => {
      sendToRenderer("diagnostics:error-log:debug-log", message);
    });
  };

  ipcMain.handle("diagnostics:error-log:start", async (_event, payload) => {
    const config = validateStartPayload(payload);

    if (config.error) {
      return { ok: false, error: config.error };
    }

    if (activeSession?.getStatus().active) {
      activeSession.cancel();
      activeSession.dispose();
    }

    activeSession = null;
    activeWriter = null;

    let writer = null;

    try {
      writer = await createSessionWriter(app.getPath("userData"));
    } catch (error) {
      // Non-fatal — session still runs; we just won't persist to disk.
      console.warn("[error-log-ipc] Failed to create session writer:", error.message);
    }

    activeWriter = writer;

    const session = new ErrorLogSession(serialManager, config);
    activeSession = session;
    attachSessionEvents(session, writer);

    try {
      return { ok: true, status: await session.start() };
    } catch (error) {
      clearActiveSession(session);
      session.dispose();
      activeWriter = null;
      return { ok: false, error: error.message };
    }
  });

  ipcMain.handle("diagnostics:error-log:cancel", async () => {
    if (!activeSession) {
      return { ok: true, status: idleStatus() };
    }

    const status = activeSession.cancel();
    activeSession = null;
    activeWriter = null;

    return { ok: true, status };
  });

  ipcMain.handle("diagnostics:error-log:status", async () => ({
    ok: true,
    status: activeSession?.getStatus() ?? idleStatus(),
  }));

  ipcMain.handle("diagnostics:error-log:export", async (_event, payload) => {
    const sessionPath = payload?.sessionPath ?? lastCompletedSessionPath;

    if (!sessionPath) {
      return { ok: false, error: "No session to export" };
    }

    const exportResult = await exportSessionToExcel(sessionPath);
    if (!exportResult.ok) {
      return exportResult;
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: "Export Excel Log",
      defaultPath: `Error_Log_Export_${dateStr}.xlsx`,
      filters: [{ name: "Excel Files", extensions: ["xlsx"] }],
    });

    if (canceled || !filePath) {
      return { ok: false, error: "User canceled" };
    }

    try {
      await fs.copyFile(exportResult.filePath, filePath);
      return { ok: true, filePath };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

  return {
    dispose() {
      for (const channel of INVOKE_CHANNELS) {
        ipcMain.removeHandler(channel);
      }

      serialManager.off("sent", handleSerialSent);
      serialManager.off("data", handleSerialData);

      activeSession?.cancel();
      activeSession = null;
      activeWriter = null;
    },
  };
}

function idleStatus() {
  return {
    state: ERROR_LOG_SESSION_STATES.IDLE,
    active: false,
    systemId: null,
    unitType: null,
    page: null,
    totalRecords: 0,
  };
}
