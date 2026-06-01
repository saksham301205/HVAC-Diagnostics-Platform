import { Play, Square, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { NativeSelect } from "../../../components/ui/select";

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
          System ID
        </label>
        <input
          type="number"
          min="1"
          max="60"
          id="error-log-system"
          value={systemId}
          onChange={(event) => {
            const val = event.target.value;
            onSystemIdChange(val === "" ? "" : Number(val));
          }}
          disabled={disabled || isRunning}
          className="h-8 py-1 px-2 border rounded-md md:w-20 text-sm focus:outline-none focus:ring-1 focus:ring-gray-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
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
