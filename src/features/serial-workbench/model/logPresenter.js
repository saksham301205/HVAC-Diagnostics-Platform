export function formatLogEntry(entry) {
  const time = formatTime(entry.timestamp);

  if (entry.type === "tx") {
    return `[${time}] [SEND]${formatSystemText(entry)} ${entry.rawHex}`;
  }

  if (entry.type === "rx") {
    return `[${time}] [RECV]${formatSystemText(entry)} ${entry.rawHex}`;
  }

  if (entry.type === "timeout") {
    return `[${time}] [TIMEOUT]${formatSystemText(entry)} No response after ${entry.timeoutMs} ms`;
  }

  if (entry.type === "error") {
    return `[${time}] [ERROR] ${entry.message}`;
  }

  return `[${time}] [INFO] ${entry.message || "Serial status updated."}`;
}

export function getLogClassName(type) {
  const classNames = {
    tx: "text-green-400",
    rx: "text-yellow-300",
    error: "text-red-400",
    timeout: "text-orange-300",
    status: "text-blue-300",
  };

  return classNames[type] || "text-gray-300";
}

export function serializeLogs(logs) {
  return logs
    .slice()
    .reverse()
    .map((entry) => formatLogEntry(entry))
    .join("\n");
}

export function buildLogFileName(date = new Date()) {
  return `vrf-serial-logs-${date.toISOString().slice(0, 10)}.txt`;
}

function formatTime(timestamp) {
  if (!timestamp) {
    return "--:--:--";
  }

  return new Date(timestamp).toLocaleTimeString();
}

function formatSystemText(entry) {
  return entry.metadata?.systemId ? ` Sys ${entry.metadata.systemId}` : "";
}
