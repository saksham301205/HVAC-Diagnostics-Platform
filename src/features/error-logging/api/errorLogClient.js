const DIAGNOSTICS_EVENTS = [
  "diagnostics:error-log:page-complete",
  "diagnostics:error-log:error",
  "diagnostics:error-log:complete",
  "diagnostics:error-log:cancelled",
  "diagnostics:error-log:debug-log",
];

const RAW_FRAME_EVENTS = [
  "serial:sent",
  "serial:data",
];

export function getErrorLogClient() {
  if (typeof window === "undefined" || !window.vrfDiagnostics) {
    return null;
  }

  return {
    startErrorLog: (config) => window.vrfDiagnostics.startErrorLog(config),
    cancelErrorLog: () => window.vrfDiagnostics.cancelErrorLog(),
    getStatus: () => window.vrfDiagnostics.getStatus(),
    exportErrorLog: (payload) => window.vrfDiagnostics.exportErrorLog(payload),
    onEvent: (channel, callback) => {
      if (!DIAGNOSTICS_EVENTS.includes(channel)) {
        throw new Error(`Unsupported diagnostics event: ${channel}`);
      }

      return window.vrfDiagnostics.onEvent(channel, callback);
    },
    onRawFrame: (callback) => {
      if (!window.vrfSerial) {
        return () => {};
      }

      const disposers = RAW_FRAME_EVENTS.map((channel) =>
        window.vrfSerial.onEvent(channel, (payload) => {
          if (payload?.metadata?.diagnostic === "error-log") {
            callback({
              ...payload,
              channel,
            });
          }
        }),
      );

      return () => {
        for (const dispose of disposers) {
          dispose();
        }
      };
    },
  };
}
