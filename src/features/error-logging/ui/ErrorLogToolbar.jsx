import { Play, Square, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { NativeSelect } from "../../../components/ui/select";

const SYSTEM_OPTIONS = Array.from({ length: 60 }, (_, index) => index + 1);
const UNIT_OPTIONS = [
  { label: "ODU", value: 0x09 },
  { label: "IDU", value: 0x01 },
];

export function ErrorLogToolbar({
  disabled,
  isRunning,
  isStarting,
  systemId,
  unitType,
  onCancel,
  onStart,
  onSystemIdChange,
  onUnitTypeChange,
}) {
  return (
    <div className="flex items-center gap-4 pl-1">
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-600 uppercase whitespace-nowrap" htmlFor="error-log-system">
          System
        </label>
        <NativeSelect
          id="error-log-system"
          value={systemId}
          onChange={(event) => onSystemIdChange(Number(event.target.value))}
          disabled={disabled || isRunning}
          className="h-8 py-1 md:w-28 text-sm"
        >
          {SYSTEM_OPTIONS.map((option) => (
            <option key={option} value={option}>
              Sys {option}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-600 uppercase whitespace-nowrap" htmlFor="error-log-unit">
          Unit
        </label>
        <NativeSelect
          id="error-log-unit"
          value={unitType}
          onChange={(event) => onUnitTypeChange(Number(event.target.value))}
          disabled={disabled || isRunning}
          className="h-8 py-1 w-20 text-sm"
        >
          {UNIT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex gap-2 ml-1">
        <Button
          size="sm"
          className="w-24 h-8"
          disabled={disabled || isRunning || isStarting}
          onClick={onStart}
        >
          {isStarting ? <RefreshCw className="w-4 h-4 mr-1 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
          Start
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="w-24 h-8"
          disabled={!isRunning}
          onClick={onCancel}
        >
          <Square className="w-4 h-4 mr-1" />
          Cancel
        </Button>
      </div>
    </div>
  );
}
