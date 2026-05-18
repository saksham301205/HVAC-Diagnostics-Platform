import { useCallback } from "react";
import { ConnectionPanel } from "./ConnectionPanel";
import { SerialLogPanel } from "./SerialLogPanel";
import { SystemRequestPanel } from "./SystemRequestPanel";
import { useSerialWorkbench } from "../model/useSerialWorkbench";

export function SerialWorkbench() {
  const workbench = useSerialWorkbench();

  const notifyFailure = useCallback((result) => {
    if (!result.ok && result.message) {
      alert(result.message);
    }
  }, []);

  const handleRefreshPorts = useCallback(async () => {
    const result = await workbench.actions.refreshPorts();

    if (!result.ok && result.error) {
      alert(result.error);
    }
  }, [workbench.actions]);

  const handleToggleConnection = useCallback(async () => {
    notifyFailure(await workbench.actions.toggleConnection());
  }, [notifyFailure, workbench.actions]);

  const handleSendFrame = useCallback(async () => {
    notifyFailure(await workbench.actions.sendRequestFrame());
  }, [notifyFailure, workbench.actions]);

  const handleSaveLogs = useCallback(() => {
    notifyFailure(workbench.actions.saveLogs());
  }, [notifyFailure, workbench.actions]);

  return (
    <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto w-full">
      <div className="lg:col-span-4 space-y-6">
        <ConnectionPanel
          isBridgeAvailable={workbench.isBridgeAvailable}
          isConnected={workbench.isConnected}
          ports={workbench.ports}
          selectedPort={workbench.selectedPort}
          statusMessage={workbench.statusMessage}
          onPortChange={workbench.actions.setSelectedPort}
          onRefreshPorts={handleRefreshPorts}
          onToggleConnection={handleToggleConnection}
        />
        <SystemRequestPanel
          busy={workbench.busy}
          isBridgeAvailable={workbench.isBridgeAvailable}
          isConnected={workbench.isConnected}
          requestHex={workbench.requestHex}
          systemId={workbench.systemId}
          systemOptions={workbench.systemOptions}
          onRequestHexChange={workbench.actions.setRequestHex}
          onSendFrame={handleSendFrame}
          onSystemIdChange={workbench.actions.setSystemId}
        />
      </div>

      <div className="lg:col-span-8 flex flex-col min-h-[500px]">
        <SerialLogPanel logs={workbench.logs} onSaveLogs={handleSaveLogs} />
      </div>
    </main>
  );
}
