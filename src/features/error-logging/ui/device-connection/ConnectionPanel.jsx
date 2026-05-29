import { Plug, Unplug, RefreshCw } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import { NativeSelect } from "../../../../components/ui/select";
import { cn } from "../../../../lib/utils";

function formatPortLabel(port) {
  if (port.friendlyName) {
    return `${port.path} - ${port.friendlyName}`;
  }
  return port.path;
}

export function ConnectionPanel({
  isBridgeAvailable,
  isConnected,
  ports,
  selectedPort,
  statusMessage,
  isRefreshing,
  isConnecting,
  onPortChange,
  onRefreshPorts,
  onToggleConnection,
}) {
  return (
    <div className="flex items-center gap-3 pr-4 border-r border-gray-200">
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-600 uppercase whitespace-nowrap" htmlFor="serial-port">
          COM Port
        </label>
        <NativeSelect
          id="serial-port"
          value={selectedPort}
          onChange={(event) => onPortChange(event.target.value)}
          disabled={isConnected || !isBridgeAvailable}
          className="h-8 py-1 text-sm md:w-48 lg:w-64"
        >
          <option value="">{isBridgeAvailable ? "Select port..." : "Unavailable"}</option>
          {ports.map((serialPort) => (
             <option key={serialPort.path} value={serialPort.path} title={formatPortLabel(serialPort)}>
               {formatPortLabel(serialPort)}
             </option>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onRefreshPorts}
          disabled={isConnected || !isBridgeAvailable || isRefreshing}
          title="Refresh Ports"
        >
          <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
        </Button>
      </div>

      <Button
        variant={isConnected ? "destructive" : "default"}
        size="sm"
        className="w-28 h-8 shrink-0 cursor-pointer"
        onClick={onToggleConnection}
        disabled={!isBridgeAvailable || isConnecting || (!selectedPort && !isConnected)}
      >
        {isConnecting ? (
          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
        ) : isConnected ? (
          <Unplug className="w-4 h-4 mr-2" />
        ) : (
          <Plug className="w-4 h-4 mr-2" />
        )}
        {isConnected ? "Disconnect" : isConnecting ? "Waiting" : "Connect"}
      </Button>

      <div className="flex items-center gap-1.5 w-32 shrink-0">
        <div className={cn("w-2 h-2 rounded-full shrink-0", isConnected ? "bg-green-500" : "bg-gray-300")} />
        <span className="text-[11px] text-gray-600 font-medium truncate" title={statusMessage}>
          {statusMessage || "Disconnected"}
        </span>
      </div>
    </div>
  );
}
