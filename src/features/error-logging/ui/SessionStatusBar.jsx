import { AlertCircle, CheckCircle2, Circle, Loader2, XCircle, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";

const STATE_LABELS = {
  idle: "Idle",
  starting: "Starting",
  complete: "Complete",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function SessionStatusBar({ error, isBridgeAvailable, page, recordsCount, state, onRetry }) {
  const status = resolveStatus(state);
  const StatusIcon = status.icon;

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <StatusIcon className={["w-4 h-4 shrink-0", status.color].join(" ")} />
        <div className="min-w-0">
          <div className="text-sm font-medium text-gray-900">{status.label}</div>
          <div className="text-xs text-gray-500 truncate">
            {isBridgeAvailable ? status.detail : "Diagnostics bridge unavailable"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span className="rounded-md bg-gray-100 px-2 py-1">Page {page ?? "-"}</span>
        <span className="rounded-md bg-gray-100 px-2 py-1">{recordsCount} records</span>
        {error ? (
          <span className="rounded-md bg-red-50 px-2 py-1 flex items-center gap-2 text-red-700">
            {error.message || error.reason}
            {onRetry && state === "failed" && (
              <Button variant="ghost" size="sm" className="h-6 px-2 text-red-700 hover:text-red-900 ml-2" onClick={onRetry}>
                <RefreshCw className="w-3 h-3 mr-1" />
                Retry
              </Button>
            )}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function resolveStatus(state) {
  if (state === "complete") {
    return {
      icon: CheckCircle2,
      color: "text-green-600",
      label: STATE_LABELS.complete,
      detail: "Session finished",
    };
  }

  if (state === "failed") {
    return {
      icon: XCircle,
      color: "text-red-600",
      label: STATE_LABELS.failed,
      detail: "Session stopped",
    };
  }

  if (state === "cancelled") {
    return {
      icon: AlertCircle,
      color: "text-amber-600",
      label: STATE_LABELS.cancelled,
      detail: "Session cancelled",
    };
  }

  if (state === "starting" || state.startsWith("page-")) {
    return {
      icon: Loader2,
      color: "text-blue-600 animate-spin",
      label: state === "starting" ? STATE_LABELS.starting : `Reading ${state.replaceAll("-", " ")}`,
      detail: "Diagnostic session running",
    };
  }

  return {
    icon: Circle,
    color: "text-gray-400",
    label: STATE_LABELS.idle,
    detail: "Ready",
  };
}
