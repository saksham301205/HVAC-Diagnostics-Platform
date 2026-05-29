import { cn } from "../../../lib/utils";

const COLUMNS = [
  { key: "row", label: "#", width: 40 },
  { key: "recordType", label: "TYPE", width: 60 },
  { key: "timestamp", label: "TIMESTAMP", width: 140 },
  { key: "errorCode", label: "ERR", width: 50 },
  { key: "errorLabel", label: "LABEL", width: 180 },
  { key: "unitId", label: "UNIT", width: 60 },
  { key: "generalToc", label: "TOC", width: 60 },
  { key: "tliq", label: "TLIQ", width: 60 },
  { key: "tgas", label: "TGAS", width: 60 },
  { key: "roomTemp", label: "ROOM", width: 60 },
  { key: "inputHighPressure", label: "H.PR", width: 60 },
  { key: "inputLowPressure", label: "L.PR", width: 60 },
  { key: "outputFan1Speed", label: "FAN1", width: 60 },
  { key: "actualFanSpeed", label: "FAN(A)", width: 60 },
  { key: "raw", label: "RAW HEX", width: 300 },
];

const TOTAL_WIDTH = COLUMNS.reduce((sum, col) => sum + col.width, 0);

export function ErrorRecordTable({ records }) {
  return (
    <div className="h-full flex flex-col bg-white overflow-hidden text-xs">
      {/* Sticky header + scrollable body share one horizontal scroll container */}
      <div className="flex-1 min-h-0 overflow-auto">
        <table
          className="border-separate border-spacing-0 font-mono"
          style={{ minWidth: TOTAL_WIDTH, width: "100%" }}
        >
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#f3f4f6] text-[#4b5563] font-bold shadow-sm">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className="px-2 py-1.5 border-b border-r border-gray-300 text-left font-bold select-none whitespace-nowrap overflow-hidden"
                  style={{ width: col.width, maxWidth: col.width }}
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
                  colSpan={COLUMNS.length}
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
                      "hover:bg-yellow-50 cursor-default transition-colors",
                      isEven ? "bg-white" : "bg-[#fafafa]",
                    )}
                  >
                    {COLUMNS.map((col) => {
                      const isError = col.key === "errorCode" && record?.[col.key];
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "px-2 py-1 border-b border-r border-gray-100 whitespace-nowrap overflow-hidden text-ellipsis",
                            col.key === "raw" ? "text-gray-400" : "text-gray-700",
                            isError && "bg-red-50 text-red-600 font-bold",
                          )}
                          style={{ width: col.width, maxWidth: col.width }}
                          title={
                            col.key === "raw"
                              ? String(record?.raw ?? "")
                              : String(record?.[col.key] ?? "")
                          }
                        >
                          {renderCell(record, col.key, index)}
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
