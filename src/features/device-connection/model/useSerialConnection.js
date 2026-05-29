import { useCallback, useEffect, useMemo, useState } from "react";
import { createRequestId, getSerialBridge } from "../api/serialBridge";
import { FRAME_OPTIONS, MAX_LOG_ENTRIES, REQUEST_TIMEOUT_MS } from "../config/serialDefaults";

const SERIAL_EVENTS = [
  "serial:status",
  "serial:sent",
  "serial:data",
  "serial:error",
  "serial:timeout",
  "serial:ports-changed",
];

const INITIAL_STATUS = {
  connected: false,
  port: null,
  busy: false,
  message: "Disconnected",
};

export function useSerialConnection() {
  const serialApi = useMemo(() => getSerialBridge(), []);
  const [ports, setPorts] = useState([]);
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [logs, setLogs] = useState(() => {
    if (typeof window !== "undefined" && !window.vrfSerial) {
      return [
        {
          timestamp: new Date().toISOString(),
          type: "status",
          message: "Serial bridge unavailable. Start the Electron shell to access COM ports.",
        },
      ];
    }

    return [];
  });
  const [busy, setBusy] = useState(false);

  const isBridgeAvailable = Boolean(serialApi);

  const addLog = useCallback((entry) => {
    setLogs((current) => [
      {
        timestamp: new Date().toISOString(),
        ...entry,
      },
      ...current,
    ].slice(0, MAX_LOG_ENTRIES));
  }, []);

  const refreshPorts = useCallback(async () => {
    if (!serialApi) {
      const error = "COM bridge unavailable. Run the app in Electron to use serial ports.";
      addLog({ type: "error", message: error });
      return { ok: false, ports: [], error };
    }

    const result = await serialApi.listPorts();

    if (result.ok) {
      setPorts(result.ports);
    } else {
      addLog({ type: "error", message: result.error });
    }

    return result;
  }, [addLog, serialApi]);

  const connect = useCallback(async (path, options = {}) => {
    if (!serialApi) {
      return {
        ok: false,
        error: "COM bridge unavailable. Run the app in Electron.",
      };
    }

    const result = await serialApi.connect({
      path,
      options,
      frameOptions: FRAME_OPTIONS,
    });

    if (!result.ok) {
      addLog({ type: "error", message: result.error });
    }

    return result;
  }, [addLog, serialApi]);

  const disconnect = useCallback(async () => {
    if (!serialApi) {
      return {
        ok: false,
        error: "COM bridge unavailable. Run the app in Electron.",
      };
    }

    return serialApi.disconnect();
  }, [serialApi]);

  const sendFrame = useCallback(async (frameHex, metadata = {}) => {
    if (!serialApi) {
      return {
        ok: false,
        error: "COM bridge unavailable. Run the app in Electron.",
      };
    }

    setBusy(true);

    const result = await serialApi.sendFrame({
      requestId: createRequestId(),
      frameHex,
      timeoutMs: REQUEST_TIMEOUT_MS,
      metadata,
    });

    if (!result.ok) {
      setBusy(false);
      addLog({ type: "error", message: result.error });
    }

    return result;
  }, [addLog, serialApi]);

  useEffect(() => {
    if (!serialApi) {
      return undefined;
    }

    const disposers = SERIAL_EVENTS.map((channel) =>
      serialApi.onEvent(channel, (payload) => {
        if (channel === "serial:status") {
          setStatus((current) => ({
            ...current,
            ...payload,
            busy: false,
          }));
          setBusy(false);
          addLog({ type: "status", ...payload });
        }

        if (channel === "serial:sent") {
          setBusy(true);
          addLog({ type: "tx", ...payload });
        }

        if (channel === "serial:data") {
          setBusy(false);
          setStatus((current) => ({ ...current, busy: false }));
          addLog({ type: "rx", ...payload });
        }

        if (channel === "serial:error") {
          setBusy(false);
          setStatus((current) => ({ ...current, busy: false }));
          addLog({ type: "error", ...payload });
        }

        if (channel === "serial:timeout") {
          setBusy(false);
          setStatus((current) => ({ ...current, busy: false }));
          addLog({ type: "timeout", ...payload });
        }

        if (channel === "serial:ports-changed") {
          setPorts(payload.ports);
        }
      })
    );

    serialApi.getStatus().then((result) => {
      if (result.ok) {
        setStatus((current) => ({ ...current, ...result.status }));
        setBusy(Boolean(result.status.busy));
      }
    });

    const refreshTimer = window.setTimeout(() => {
      refreshPorts();
    }, 0);

    return () => {
      window.clearTimeout(refreshTimer);

      for (const dispose of disposers) {
        dispose();
      }
    };
  }, [addLog, refreshPorts, serialApi]);

  return {
    ports,
    status: {
      ...status,
      busy,
    },
    logs,
    busy,
    isBridgeAvailable,
    refreshPorts,
    connect,
    disconnect,
    sendFrame,
  };
}
