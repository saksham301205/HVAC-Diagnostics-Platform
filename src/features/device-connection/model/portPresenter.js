export function formatPortLabel(serialPort) {
  const details = serialPort.manufacturer || serialPort.friendlyName;

  return details && details !== serialPort.path
    ? `${serialPort.path} - ${details}`
    : serialPort.path;
}
