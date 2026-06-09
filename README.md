# HVAC Diagnostics Platform

Desktop-based diagnostic and monitoring platform for VRF/HVAC systems.

## Overview

The HVAC Diagnostics Platform is an Electron-based desktop application designed to communicate with VRF HVAC equipment through serial interfaces, collect diagnostic information, decode protocol frames, and analyze fault conditions.

The platform provides service engineers with a unified environment for monitoring equipment health, troubleshooting faults, exporting reports, and reviewing operational data.

## Key Features

* Serial port communication with HVAC devices
* Real-time fault monitoring
* Error log decoding and analysis
* Diagnostic frame inspection
* Excel export and reporting
* Desktop application built with Electron and React
* Modular IPC architecture
* Industrial service and maintenance workflow support

## Technology Stack

* Electron
* React
* Vite
* JavaScript
* SerialPort
* Node.js

## Architecture

The application follows a two-layer architecture:

### Electron Main Process

* Hardware communication
* Serial port management
* Protocol frame processing
* Diagnostic session handling

### React Renderer Process

* User interface
* Diagnostic visualization
* Error reporting
* Data presentation

## Use Cases

* HVAC service diagnostics
* VRF system troubleshooting
* Fault log collection
* Maintenance reporting
* Protocol analysis

## License

For educational and research purposes.
