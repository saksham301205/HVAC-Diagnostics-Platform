const { contextBridge, ipcRenderer } = require("electron");

const SERIAL_EVENTS = [
  "serial:status",
  "serial:sent",
  "serial:data",
  "serial:error",
  "serial:timeout",
  "serial:ports-changed",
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
