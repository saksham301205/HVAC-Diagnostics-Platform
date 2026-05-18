import { useCallback, useMemo, useState } from "react";
import { DEFAULT_REQUEST_HEX, SERIAL_OPTIONS, SYSTEM_OPTIONS } from "../config/serialDefaults";
import { buildLogFileName, serializeLogs } from "./logPresenter";
import { isValidHexFrameInput } from "./hexFrame";
import { useSerialConnection } from "./useSerialConnection";

export function useSerialWorkbench() {
  const [selectedPort, setSelectedPort] = useState("");
  const [systemId, setSystemId] = useState("1");
  const [requestHex, setRequestHex] = useState(DEFAULT_REQUEST_HEX);
  const {
    ports,
    status,
    logs,
    busy,
    isBridgeAvailable,
    refreshPorts,
    connect,
    disconnect,
    sendFrame,
  } = useSerialConnection();

  const isConnected = status.connected;

  const statusMessage = useMemo(() => {
    if (isConnected) {
      return `Connected to ${status.port}`;
    }

    return status.message || "Disconnected";
  }, [isConnected, status.message, status.port]);

  const toggleConnection = useCallback(async () => {
    if (isConnected) {
      const result = await disconnect();
      return result.ok ? { ok: true } : { ok: false, message: result.error };
    }

    if (!selectedPort) {
      return { ok: false, message: "Please select a port first." };
    }

    const result = await connect(selectedPort, SERIAL_OPTIONS);
    return result.ok ? { ok: true } : { ok: false, message: result.error };
  }, [connect, disconnect, isConnected, selectedPort]);

  const sendRequestFrame = useCallback(async () => {
    if (!requestHex.trim()) {
      return { ok: false, message: "Please enter a request frame in HEX format." };
    }

    if (!isValidHexFrameInput(requestHex)) {
      return { ok: false, message: "Invalid HEX request frame. Use even-length HEX bytes." };
    }

    const result = await sendFrame(requestHex, { systemId });
    return result.ok ? { ok: true } : { ok: false, message: result.error };
  }, [requestHex, sendFrame, systemId]);

  const saveLogs = useCallback(() => {
    if (logs.length === 0) {
      return { ok: false, message: "No logs are available to save." };
    }

    const blob = new Blob([serializeLogs(logs)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = buildLogFileName();
    anchor.click();
    URL.revokeObjectURL(url);

    return { ok: true };
  }, [logs]);

  const actions = useMemo(() => ({
    refreshPorts,
    saveLogs,
    sendRequestFrame,
    setRequestHex,
    setSelectedPort,
    setSystemId,
    toggleConnection,
  }), [refreshPorts, saveLogs, sendRequestFrame, toggleConnection]);

  return {
    ports,
    status,
    logs,
    busy,
    isConnected,
    isBridgeAvailable,
    selectedPort,
    systemId,
    requestHex,
    statusMessage,
    systemOptions: SYSTEM_OPTIONS,
    actions,
  };
}
