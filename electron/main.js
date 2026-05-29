import { app, BrowserWindow, session } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerErrorLogIpc } from "./diagnostics/error-log-ipc.js";
import { registerSerialIpc } from "./serial/serial-ipc.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let serialBridge = null;
let diagnosticsBridge = null;

// All environment/app state checks are done inside whenReady so app.isPackaged is reliable.

const DEV_ORIGINS = new Set(
  ["http://localhost:5173", process.env.VITE_DEV_SERVER_URL].filter(Boolean),
);

const CSP_DEV =
  "default-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:5173 ws://localhost:5173; " +
  "img-src 'self' data:; " +
  "connect-src 'self' http://localhost:5173 ws://localhost:5173";

const CSP_PROD =
  "default-src 'self'; " +
  "script-src 'self' 'unsafe-inline'; " +
  "style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; " +
  "connect-src 'self'";

function createMainWindow(isDev) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Block navigation to non-app URLs
  mainWindow.webContents.on("will-navigate", (event, url) => {
    try {
      const { origin, protocol } = new URL(url);
      if (protocol === "file:") return;
      if (!isDev || !DEV_ORIGINS.has(origin)) {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });

  // Deny all window.open calls
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  serialBridge = registerSerialIpc(mainWindow);
  diagnosticsBridge = registerErrorLogIpc(mainWindow, serialBridge.serialManager);

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    diagnosticsBridge?.dispose();
    diagnosticsBridge = null;
    serialBridge?.dispose();
    serialBridge = null;
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  const isDev = Boolean(process.env.VITE_DEV_SERVER_URL) || !app.isPackaged;

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [isDev ? CSP_DEV : CSP_PROD],
      },
    });
  });

  createMainWindow(isDev);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(isDev);
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  diagnosticsBridge?.dispose();
  serialBridge?.serialManager.disconnect().catch(() => {});
});
