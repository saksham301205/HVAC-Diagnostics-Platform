const { contextBridge, ipcRenderer } = require("electron");

const SERIAL_EVENTS = [
  "serial:status",
  "serial:sent",
  "serial:data",
  "serial:error",
  "serial:timeout",
  "serial:ports-changed",
];

const DIAGNOSTICS_EVENTS = [
  "diagnostics:error-log:page-complete",
  "diagnostics:error-log:error",
  "diagnostics:error-log:complete",
  "diagnostics:error-log:cancelled",
  "diagnostics:error-log:debug-log",
];

contextBridge.exposeInMainWorld("vrfSerial", {
  listPorts: () => ipcRenderer.invoke("serial:list-ports"),
  connect: (config) => ipcRenderer.invoke("serial:connect", config),
  disconnect: () => ipcRenderer.invoke("serial:disconnect"),
  sendFrame: (payload) => ipcRenderer.invoke("serial:send-frame", payload),
  getStatus: () => ipcRenderer.invoke("serial:get-status"),

  onEvent: (channel, callback) => {
    if (!SERIAL_EVENTS.includes(channel)) {
      throw new Error(`Unsupported serial event: ${channel}`);
    }

    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on(channel, listener);

    return () => ipcRenderer.removeListener(channel, listener);
  },
});

contextBridge.exposeInMainWorld("vrfDiagnostics", {
  startErrorLog: (config) => ipcRenderer.invoke("diagnostics:error-log:start", config),
  cancelErrorLog: () => ipcRenderer.invoke("diagnostics:error-log:cancel"),
  getStatus: () => ipcRenderer.invoke("diagnostics:error-log:status"),
  exportErrorLog: (payload) => ipcRenderer.invoke("diagnostics:error-log:export", payload),

  onEvent: (channel, callback) => {
    if (!DIAGNOSTICS_EVENTS.includes(channel)) {
      throw new Error(`Unsupported diagnostics event: ${channel}`);
    }

    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on(channel, listener);

    return () => ipcRenderer.removeListener(channel, listener);
  },
});
