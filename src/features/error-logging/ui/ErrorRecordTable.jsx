import { useState } from "react";
import { cn } from "../../../lib/utils";

const ODU_COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "timestamp", label: "DATE/TIME", width: 130 },
  { key: "unitId", label: "TYPE", width: 50 },
  { key: "errorCode", label: "ERROR", width: 55 },
  { key: "errorLabel", label: "LABEL", width: 150 },
  { key: "generalToc", label: "TOC", width: 50 },
  { key: "generalLiquidInjection", label: "LIQ_INJ", width: 65 },
  { key: "debug", label: "DBG", width: 45 },
  { key: "generalEcc", label: "ECC", width: 45 },
  { key: "outputPwm", label: "PWM", width: 45 },
  { key: "outputFix1", label: "FIX1", width: 45 },
  { key: "outputFix2", label: "FIX2", width: 45 },
  { key: "outputWv4", label: "4 WAY", width: 50 },
  { key: "outputHotd", label: "HOTD", width: 50 },
  { key: "outputExv1", label: "EXV1", width: 50 },
  { key: "outputExv2", label: "EXV2", width: 50 },
  { key: "outputFan1Speed", label: "FAN1", width: 50 },
  { key: "outputFan2Speed", label: "FAN2", width: 50 },
  { key: "inputHighPressure", label: "HPR", width: 50 },
  { key: "inputLowPressure", label: "LPR", width: 50 },
  { key: "inputCurrentD", label: "CURR-D", width: 60 },
  { key: "inputCurrentF1", label: "CURR-F1", width: 60 },
  { key: "inputCurrentF2", label: "CURR-F2", width: 60 },
  { key: "inputDlt1", label: "DLT1", width: 50 },
  { key: "inputDlt2", label: "DLT2", width: 50 },
  { key: "inputDlt3", label: "DLT3", width: 50 },
  { key: "inputTgas1", label: "TGAS1", width: 55 },
  { key: "inputTgas2", label: "TGAS2", width: 55 },
  { key: "inputTliq1", label: "TLIQ1", width: 55 },
  { key: "inputTliq2", label: "TLIQ2", width: 55 },
  { key: "inputTamb", label: "TAMB", width: 50 },
  { key: "inputVolt", label: "VOLT", width: 50 },
  { key: "priorityFix1", label: "PRI-F1", width: 60 },
  { key: "priorityFix2", label: "PRI-F2", width: 60 },
  { key: "priorityStartupFlag", label: "STARTUP", width: 65 },
  { key: "raw", label: "RAW HEX", width: 200 },
];

const IDU_COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "timestamp", label: "DATE/TIME", width: 130 },
  { key: "unitId", label: "IDU NO", width: 60 },
  { key: "errorCode", label: "ERROR", width: 55 },
  { key: "errorLabel", label: "LABEL", width: 150 },
  { key: "inputTliq1", label: "TLIQ", width: 50 },
  { key: "inputTgas1", label: "TGAS", width: 50 },
  { key: "exv", label: "EXV", width: 50 },
  { key: "drainPumpStatus", label: "DRAIN PUMP", width: 85 },
  { key: "actualFanSpeed", label: "ACTUAL FAN", width: 85 },
  { key: "inputTamb", label: "T ROOM", width: 65 },
  { key: "dcl", label: "DCL", width: 45 },
  { key: "raw", label: "RAW HEX", width: 200 },
];

export function ErrorRecordTable({ records, unitType = "ODU" }) {
  const columns = unitType === "IDU" ? IDU_COLUMNS : ODU_COLUMNS;
  const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
  const [activeCell, setActiveCell] = useState(null);

  const handleCellClick = (e, rowIndex, colKey) => {
    e.stopPropagation();
    if (activeCell?.row === rowIndex && activeCell?.col === colKey) {
      setActiveCell(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const popupPos = window.innerHeight - rect.bottom < 150 ? 'top' : 'bottom';
      setActiveCell({ row: rowIndex, col: colKey, pos: popupPos });
    }
  };

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden text-[11px]" onClick={() => setActiveCell(null)}>
      <div className="flex-1 min-h-0 overflow-auto">
        <table
          className="border-separate border-spacing-0 font-mono table-fixed pb-24"
          style={{ width: Math.max(totalWidth, 1000) }}
        >
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#f3f4f6] text-[#4b5563] shadow-sm">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-2 py-1 border-b border-r border-gray-300 text-left font-bold select-none truncate"
                  style={{ width: col.width }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {records.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center text-gray-400 italic py-8"
                >
                  [ No data records found ]
                </td>
              </tr>
            ) : (
              records.map((record, index) => {
                const isEven = index % 2 === 0;
                return (
                  <tr
                    key={index}
                    className={cn(
                      "hover:bg-blue-50/50 transition-colors",
                      isEven ? "bg-white" : "bg-[#fafafa]",
                    )}
                  >
                    {columns.map((col) => {
                      const isError = col.key === "errorCode" && record?.[col.key];
                      const cellValue = renderCell(record, col.key, index);
                      const isSelected = activeCell?.row === index && activeCell?.col === col.key;
                      const isHoverable = col.key === "raw" || col.key === "errorLabel" || col.key === "timestamp";

                      return (
                        <td
                          key={col.key}
                          onClick={(e) => cellValue && handleCellClick(e, index, col.key)}
                          className={cn(
                            "px-2 py-1 border-b border-r border-gray-200 relative group/cell cursor-pointer",
                            col.key === "raw" ? "text-gray-400" : "text-gray-700",
                            isError && "bg-red-50 text-red-600 font-bold",
                            isSelected && "z-30 bg-blue-100/50"
                          )}
                          style={{ width: col.width }}
                        >
                          <div className="truncate w-full">{cellValue}</div>
                          
                          {(isSelected || isHoverable) && cellValue && (
                            <div 
                              className={cn(
                                "absolute left-4 z-[100] bg-white text-gray-900 p-3 rounded-lg shadow-xl border border-gray-200 font-mono font-medium leading-relaxed cursor-text break-all w-max max-w-[700px]",
                                isSelected ? "block" : "hidden group-hover/cell:block",
                                (isSelected ? activeCell.pos === 'top' : false) ? "bottom-full mb-1" : "top-full mt-1"
                              )}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {cellValue}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderCell(record, key, index) {
  if (!record) return "";

  if (key === "row") {
    return index + 1;
  }

  const value = record[key];

  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }

  return String(value);
}