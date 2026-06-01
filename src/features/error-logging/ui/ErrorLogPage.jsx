import { useCallback, useState, useEffect } from "react";
import { toast } from "sonner";
import { ErrorLogToolbar } from "./ErrorLogToolbar";
import { ErrorRecordTable } from "./ErrorRecordTable";
import { SessionStatusBar } from "./SessionStatusBar";
import { useErrorLogSession } from "../model/useErrorLogSession";
import { useSerialPort } from "../../../hooks/useSerialPort";
import { ConnectionPanel } from "./device-connection/ConnectionPanel";
import { RawFrameModal } from "./RawFrameModal";
import { Button } from "../../../components/ui/button";
import { Terminal, Download, RefreshCw } from "lucide-react";

const UNIT_ODU = 0x09;

export function ErrorLogPage() {
  const session = useErrorLogSession();
  const serialProxy = useSerialPort();
  
  const [systemId, setSystemId] = useState(1);
  const [unitType, setUnitType] = useState(UNIT_ODU);
  const [isStarting, setIsStarting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [selectedPort, setSelectedPort] = useState("");
  const [isRawModalOpen, setIsRawModalOpen] = useState(false);

  useEffect(() => {
    if (serialProxy.status.connected && serialProxy.status.port) {
      setSelectedPort(serialProxy.status.port);
    }
  }, [serialProxy.status.connected, serialProxy.status.port]);

  const handleStart = useCallback(async () => {
    setIsStarting(true);
    await session.start({ systemId, unitType, timeoutMs: 2000 });
    setIsStarting(false);
  }, [session, systemId, unitType]);

  const handleCancel = useCallback(() => {
    session.cancel();
  }, [session]);

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    const result = await session.exportLog();
    setIsExporting(false);
    if (!result.ok) {
      if (result.error !== "User canceled") {
        toast.error(result.error || "Export failed");
      }
    } else {
      toast.success(`Exported to ${result.filePath}`);
    }
  }, [session]);

  const handleToggleConnection = useCallback(async () => {
    if (serialProxy.status.connected) {
      await serialProxy.disconnect();
    } else if (selectedPort) {
      setIsConnecting(true);
      await serialProxy.connect(selectedPort, { baudRate: 57600 });
      setIsConnecting(false);
    }
  }, [serialProxy, selectedPort]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        if (session.isBridgeAvailable && !session.isRunning && !isStarting && serialProxy.status.connected) {
          handleStart();
        }
      }
      if (event.key === "Escape") {
        if (session.isRunning) {
          event.preventDefault();
          handleCancel();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [session.isBridgeAvailable, session.isRunning, isStarting, serialProxy.status.connected, handleStart, handleCancel]);

  return (
    <main className="flex-1 p-4 h-[calc(100vh-73px)] w-full flex flex-col gap-3 overflow-hidden bg-gray-50">
      <div className="bg-white border border-gray-200 shadow-sm rounded-lg p-3 shrink-0 flex items-center gap-4 overflow-x-auto">
        <ConnectionPanel
          isBridgeAvailable={serialProxy.isBridgeAvailable}
          isConnected={serialProxy.status.connected}
          ports={serialProxy.ports}
          selectedPort={selectedPort}
          statusMessage={serialProxy.status.message}
          isRefreshing={serialProxy.busy}
          isConnecting={isConnecting}
          onPortChange={setSelectedPort}
          onRefreshPorts={serialProxy.refreshPorts}
          onToggleConnection={handleToggleConnection}
        />
        
        <ErrorLogToolbar
          disabled={!serialProxy.status.connected}
          isRunning={session.isRunning}
          isStarting={isStarting}
          systemId={systemId}
          unitType={unitType}
          onCancel={handleCancel}
          onStart={handleStart}
          onSystemIdChange={setSystemId}
          onUnitTypeChange={setUnitType}
        />
      </div>

      <div className="flex-1 min-h-0 bg-white border border-gray-200 shadow-sm rounded-lg overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50 shrink-0">
          <h2 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Decoded Records</h2>
          <div className="flex gap-2 items-center">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => setIsRawModalOpen(true)}
            >
              <Terminal className="w-3 h-3 mr-1" />
              View Raw Frames
            </Button>
            <Button
               size="sm"
               variant="secondary"
               className="h-7 text-xs px-2"
               disabled={session.state !== "complete" || isExporting}
               onClick={handleExport}
            >
              {isExporting ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Download className="w-3 h-3 mr-1" />}
              Export Excel
            </Button>
          </div>
        </div>
        <ErrorRecordTable records={session.records} unitType={unitType === UNIT_ODU ? "ODU" : "IDU"} />
      </div>

      <div className="shrink-0">
        <SessionStatusBar
          error={session.error}
          isBridgeAvailable={session.isBridgeAvailable}
          page={session.page}
          recordsCount={session.records.length}
          state={session.state}
          onRetry={handleStart}
        />
      </div>

      {isRawModalOpen && (
        <RawFrameModal
          isOpen={isRawModalOpen}
          onClose={() => setIsRawModalOpen(false)}
          frames={session.rawFrames}
        />
      )}
    </main>
  );
}
