import { Play } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { NativeSelect } from "../../../components/ui/select";

export function SystemRequestPanel({
  busy,
  isBridgeAvailable,
  isConnected,
  requestHex,
  systemId,
  systemOptions,
  onRequestHexChange,
  onSendFrame,
  onSystemIdChange,
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">System Selection</CardTitle>
        <p className="text-sm text-gray-500">Choose the VRF system to query.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700" htmlFor="system-id">
            VRF System (1 - 60)
          </label>
          <NativeSelect
            id="system-id"
            value={systemId}
            onChange={(event) => onSystemIdChange(event.target.value)}
          >
            {systemOptions.map((num) => (
              <option key={num} value={num}>
                System {num}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700" htmlFor="request-frame">
            Request Frame HEX
          </label>
          <input
            id="request-frame"
            value={requestHex}
            onChange={(event) => onRequestHexChange(event.target.value)}
            className="flex h-9 w-full rounded-md border border-gray-200 bg-white px-3 py-2 font-mono text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-gray-950 disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="AA 01 00 00 55"
            disabled={!isBridgeAvailable}
          />
        </div>
        <Button
          variant="default"
          className="w-full"
          disabled={!isConnected || busy || !requestHex.trim()}
          onClick={onSendFrame}
        >
          <Play className="w-4 h-4 mr-2" />
          {busy ? "Waiting for Response" : "Send Request Frame"}
        </Button>
      </CardContent>
    </Card>
  );
}
