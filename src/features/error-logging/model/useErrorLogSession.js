import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorLogClient } from "../api/errorLogClient";

const DIAGNOSTICS_EVENTS = [
  "diagnostics:error-log:page-complete",
  "diagnostics:error-log:error",
  "diagnostics:error-log:complete",
  "diagnostics:error-log:cancelled",
  "diagnostics:error-log:debug-log",
];

const MAX_RAW_FRAMES = 500;

export function useErrorLogSession() {
  const client = useMemo(() => getErrorLogClient(), []);
  const [state, setState] = useState("idle");
  const [page, setPage] = useState(null);
  const [records, setRecords] = useState([]);
  const [completedPageSet, setCompletedPageSet] = useState(() => new Set());
  const [error, setError] = useState(() =>
    client ? null : { message: "Diagnostics bridge unavailable. Run the app in Electron." },
  );
  const [rawFrames, setRawFrames] = useState([]);

  const isBridgeAvailable = Boolean(client);
  const isRunning = state === "starting" || state.startsWith("page-");
  const completedPages = completedPageSet.size;

  const start = useCallback(async ({ systemId, unitType, timeoutMs }) => {
    if (!client) {
      const message = "Diagnostics bridge unavailable. Run the app in Electron.";
      setError({ message });
      setState("failed");
      return { ok: false, error: message };
    }

    setState("starting");
    setPage(null);
    setRecords([]);
    setCompletedPageSet(new Set());
    setError(null);
    setRawFrames([]);

    const result = await client.startErrorLog({
      systemId: Number(systemId),
      unitType: Number(unitType),
      timeoutMs: timeoutMs !== undefined ? Number(timeoutMs) : undefined,
    });

    if (!result.ok) {
      setError({ message: result.error });
      setState("failed");
      return result;
    }

    setState(result.status?.state ?? "starting");
    setPage(result.status?.page ?? null);

    return result;
  }, [client]);


  const cancel = useCallback(async () => {
    if (!client) {
      const message = "Diagnostics bridge unavailable. Run the app in Electron.";
      setError({ message });
      return { ok: false, error: message };
    }

    const result = await client.cancelErrorLog();

    if (!result.ok) {
      setError({ message: result.error });
      return result;
    }

    if (isRunning) {
      setState("cancelled");
    }

    return result;
  }, [client, isRunning]);

  const exportLog = useCallback(async () => {
    if (!client) {
      return { ok: false, error: "Unavailable" };
    }
    return client.exportErrorLog({});
  }, [client]);

  useEffect(() => {
    if (!client) {
      return undefined;
    }

    const disposers = DIAGNOSTICS_EVENTS.map((channel) =>
      client.onEvent(channel, (payload) => {
        if (channel === "diagnostics:error-log:page-complete") {
          setPage(payload.page);
          setState(`page-${payload.page}`);
          setRecords((current) => [...current, ...(payload.records ?? [])]);
          setCompletedPageSet((current) => new Set([...current, payload.page]));
          setError(null);
        }

        if (channel === "diagnostics:error-log:error") {
          setPage(payload.page ?? null);
          setState("failed");
          setError(payload);
        }

        if (channel === "diagnostics:error-log:complete") {
          setPage(9);
          setState("complete");
          setRecords(Array.isArray(payload.records) ? payload.records : []);
          setCompletedPageSet(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
          setError(null);
        }

        if (channel === "diagnostics:error-log:cancelled") {
          setPage(payload.page ?? null);
          setState("cancelled");
        }

        if (channel === "diagnostics:error-log:debug-log") {
          // Backend debug log — not surfaced to UI
        }
      }),
    );

    const disposeRawFrames = client.onRawFrame((payload) => {
      setRawFrames((current) => [
        {
          timestamp: payload.timestamp ?? new Date().toISOString(),
          direction: payload.direction ?? (payload.channel === "serial:sent" ? "tx" : "rx"),
          rawHex: payload.rawHex ?? "",
          rawAscii: payload.rawAscii ?? "",
          page: payload.metadata?.page ?? null,
          requestId: payload.requestId ?? null,
        },
        ...current,
      ].slice(0, MAX_RAW_FRAMES));
    });

    client.getStatus().then((result) => {
      if (result.ok) {
        setState(result.status?.state ?? "idle");
        setPage(result.status?.page ?? null);
      }
    });

    return () => {
      for (const dispose of disposers) {
        dispose();
      }

      disposeRawFrames();
    };
  }, [client]);

  return {
    state,
    page,
    records,
    rawFrames,
    error,
    isBridgeAvailable,
    isRunning,
    completedPages,
    start,
    cancel,
    exportLog,
  };
}
