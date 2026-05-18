import { Filter, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { NativeSelect } from "../../../components/ui/select";
import { cn } from "../../../lib/utils";
import { formatPortLabel } from "../model/portPresenter";

export function ConnectionPanel({
  isBridgeAvailable,
  isConnected,
  ports,
  selectedPort,
  statusMessage,
  onPortChange,
  onRefreshPorts,
  onToggleConnection,
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Device Connection</CardTitle>
        <p className="text-sm text-gray-500">Select COM port to connect.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label className="text-sm font-medium text-gray-700" htmlFor="serial-port">
              COM Port
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefreshPorts}
              disabled={isConnected || !isBridgeAvailable}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
          <NativeSelect
            id="serial-port"
            value={selectedPort}
            onChange={(event) => onPortChange(event.target.value)}
            disabled={isConnected || !isBridgeAvailable}
          >
            <option value="">{isBridgeAvailable ? "Select a port..." : "Open app in Electron"}</option>
            {ports.map((serialPort) => (
              <option key={serialPort.path} value={serialPort.path}>
                {formatPortLabel(serialPort)}
              </option>
            ))}
          </NativeSelect>
        </div>

        <Button
          variant={isConnected ? "destructive" : "success"}
          className="w-full"
          onClick={onToggleConnection}
          disabled={!isBridgeAvailable}
        >
          <Filter className="w-4 h-4 mr-2" />
          {isConnected ? "Disconnect" : "Select Port & Connect"}
        </Button>

        <div className="flex items-center gap-2 pt-2">
          <div className={cn("w-2.5 h-2.5 rounded-full", isConnected ? "bg-green-500" : "bg-gray-400")} />
          <span className="text-sm text-gray-600 font-medium">{statusMessage}</span>
        </div>
        {isBridgeAvailable && ports.length === 0 && !isConnected && (
          <p className="text-xs text-gray-500">No COM ports detected. Connect the USB serial adapter and refresh.</p>
        )}
      </CardContent>
    </Card>
  );
}
