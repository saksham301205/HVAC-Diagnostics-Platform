import { Save } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { formatLogEntry, getLogClassName } from "../model/logPresenter";

export function SerialLogPanel({ logs, onSaveLogs }) {
  return (
    <Card className="flex-1 flex flex-col shadow-md">
      <CardHeader className="pb-4 border-b border-gray-100 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg">Real-Time Dashboard</CardTitle>
          <p className="text-sm text-gray-500">Live communication logs & frame activity.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onSaveLogs} disabled={logs.length === 0}>
            <Save className="w-4 h-4 mr-2" />
            Save Logs
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0 flex-1 relative bg-gray-900 rounded-b-xl overflow-hidden mt-0">
        <div className="absolute inset-0 p-4 overflow-y-auto font-mono text-sm space-y-2">
          {logs.length === 0 && (
            <div className="text-gray-400">[--:--:--] [INFO] Ready to connect to a COM port.</div>
          )}
          {logs.map((entry, index) => (
            <div key={`${entry.timestamp}-${index}`} className={getLogClassName(entry.type)}>
              {formatLogEntry(entry)}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
