# Simplified PRD — VRF Frame Communication & Excel Logging Application

## 1. Product Overview

The VRF Frame Communication & Logging Application is a desktop application used to communicate with VRF PCB/ODU systems using USB serial COM port communication.

The application sends predefined request frames to connected PCB/ODU devices, receives response frames, displays communication activity in real time, and automatically saves communication data into Excel files.

The application is intended for:

- VRF diagnostics
- Testing
- Commissioning
- Service workflows

The application will be built using:

- React
- Electron
- Tailwind CSS
- shadcn/ui
- `serialport` package

## 2. Problem Statement

Current VRF communication workflows are mostly manual and difficult to manage. Engineers often use serial tools and manually record communication data.

This creates problems such as:

- Manual errors
- Difficult tracking
- No centralized communication logs
- Poor visibility of request/response activity

The application should provide a simple interface for:

- Sending request frames
- Receiving response frames
- Viewing communication logs
- Saving communication data automatically

## 3. Product Goals

The application should:

- Allow users to connect to PCB/ODU devices through COM ports
- Allow users to select VRF systems
- Send predefined request frames
- Receive and display response frames
- Save communication data automatically into Excel files
- Provide a clean real-time dashboard

## 4. Functional Requirements

### 4.1 COM Port Connection

The application shall:

- Detect available COM ports
- Show COM ports in a dropdown
- Allow manual connect/disconnect
- Display connection status
- Detect disconnected devices

### 4.2 System Selection

The application shall:

- Provide a dropdown for supported VRF systems
- Change the request frame based on the selected system
- Prevent sending frames until:
  - COM port is selected
  - System is selected

### 4.3 Request Frame Sending

The application shall:

- Send predefined byte frames
- Display request frames in HEX format
- Validate frames before sending
- Allow manual frame sending

Each request shall contain:

- Timestamp
- System name
- Request HEX value

### 4.4 Response Receiving

The application shall:

- Receive response data from PCB/ODU
- Display response frames in HEX format
- Show response timestamps
- Store received response data

### 4.5 Real-Time Dashboard

The dashboard shall display:

- Selected system
- Selected COM port
- Connection status
- Sent request frames
- Received response frames
- Communication logs
- Error messages

### 4.6 Excel Auto Save

The application shall:

- Automatically save communication data into Excel files
- Create daily Excel files
- Append new rows automatically

Excel records shall contain:

- Timestamp
- System name
- COM port
- Request HEX
- Response HEX
- Status

### 4.7 Communication History

The application shall:

- Maintain communication history for the current session
- Show previous request/response records
- Allow copying HEX values
- Support basic filtering

## 5. Non-Functional Requirements

The application should:

- Provide smooth real-time communication
- Avoid UI freezing during communication
- Handle communication errors safely
- Maintain modular architecture
- Support future addition of more VRF systems

## 6. Technology Stack

### Frontend/Desktop Application

- React
- Electron
- Tailwind CSS
- shadcn/ui

### Communication

- `serialport`

### Excel Handling

- `xlsx` or `exceljs`

