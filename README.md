# VRF/DVRF Desktop Diagnostic Software

This project follows a strict two-layer architecture:
- **Electron (Main Process)**: Owns the hardware layer. It is responsible for all serial port communication, parsing raw bytes into frames, orchestrating diagnostic sessions, and writing logs to disk.
- **React (Renderer Process)**: Owns the UI. It renders the views and visualizes the diagnostic data by communicating with Electron purely through a constrained IPC bridge via Context Bridge. It never parses raw serial protocols.
