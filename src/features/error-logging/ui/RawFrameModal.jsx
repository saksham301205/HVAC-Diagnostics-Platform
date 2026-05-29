import { useState, useMemo, memo, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "../../../lib/utils";
import { NativeSelect } from "../../../components/ui/select";
import { Button } from "../../../components/ui/button";
import { List } from "react-window";

const FrameRow = memo(({ index, style, data }) => {
  const { frames, selectedIndex, setSelectedIndex } = data;
  const frame = frames[index];
  const isSelected = selectedIndex === index;
  const [popupPos, setPopupPosition] = useState('bottom');

  const handleClick = (e) => {
    e.stopPropagation();
    if (isSelected) {
      setSelectedIndex(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      if (window.innerHeight - rect.bottom < 150) {
        setPopupPosition('top');
      } else {
        setPopupPosition('bottom');
      }
      setSelectedIndex(index);
    }
  };

  const timeStr = (() => {
    try {
      return frame?.timestamp
        ? new Date(frame.timestamp).toLocaleTimeString([], {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "—";
    } catch {
      return "—";
    }
  })();

  const isTx = frame.direction === "tx";

  return (
    <div
      style={{ ...style, zIndex: isSelected ? 50 : 0 }}
      onClick={handleClick}
      className={cn(
        "flex px-4 py-2 text-sm border-b border-gray-200 font-mono items-center hover:bg-gray-100 cursor-pointer transition-colors",
        isTx ? "text-blue-700 bg-blue-50/30" : "text-gray-800",
        isSelected && "bg-blue-100/50"
      )}
    >
      <div className="w-24 shrink-0 font-bold">
        {isTx ? "TX →" : "RX ←"}
      </div>
      <div className="w-32 shrink-0 text-gray-500 text-xs">{timeStr}</div>
      <div className="w-20 shrink-0">{frame.page ?? "—"}</div>
      <div className="flex-1 pl-4 text-xs relative min-w-0">
        <div className="truncate">{frame.displayData}</div>
        
        {isSelected && (
          <div 
            className={cn(
              "absolute left-4 z-[100] bg-white text-gray-900 p-3 rounded-lg shadow-xl border border-gray-200 font-mono font-medium leading-relaxed cursor-text break-all w-max max-w-[700px]",
              popupPos === 'top' ? "bottom-full mb-1" : "top-full mt-1"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {frame.displayData}
          </div>
        )}
      </div>
    </div>
  );
});

export function RawFrameModal({ isOpen, onClose, frames = [] }) {
  const [viewMode, setViewMode] = useState("ASCII");
  const [selectedIndex, setSelectedIndex] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setSelectedIndex(null);
      return;
    }
    const handleGlobalClick = () => setSelectedIndex(null);
    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, [isOpen]);

  const formattedFrames = useMemo(() => {
    return (frames ?? []).filter(Boolean).map((frame) => {
      const data = viewMode === "ASCII" ? (frame.rawAscii ?? "") : (frame.rawHex ?? "");
      return {
        ...frame,
        displayData: data || "(No data)",
      };
    });
  }, [frames, viewMode]);

  const rowData = useMemo(() => ({
    frames: formattedFrames,
    selectedIndex,
    setSelectedIndex
  }), [formattedFrames, selectedIndex, setSelectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Raw Diagnostic Frames</h2>
          <div className="flex items-center gap-3">
            <NativeSelect
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value)}
              className="h-10 text-sm"
            >
              <option value="ASCII">ASCII</option>
              <option value="HEX">HEX</option>
            </NativeSelect>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Column Headers */}
        <div className="flex px-4 py-2 border-b border-gray-200 bg-gray-100 text-xs font-semibold text-gray-600 uppercase shrink-0">
          <div className="w-24 shrink-0">Dir</div>
          <div className="w-32 shrink-0">Time</div>
          <div className="w-20 shrink-0">Page</div>
          <div className="flex-1 pl-4">Frame Data ({viewMode})</div>
        </div>

        {/* Scrollable rows using react-window */}
        <div className="flex-1 min-h-0 bg-gray-50 flex">
          {formattedFrames.length === 0 ? (
            <div className="flex items-center justify-center w-full h-full text-gray-500 text-sm">
              No frames captured yet.
            </div>
          ) : (
            <div className="flex-1 h-full w-full relative">
              <List
                className="absolute inset-0 h-full w-full overflow-x-hidden"
                rowCount={formattedFrames.length}
                rowHeight={60}
                rowComponent={FrameRow}
                rowProps={{ data: rowData }}
                itemData={rowData}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
