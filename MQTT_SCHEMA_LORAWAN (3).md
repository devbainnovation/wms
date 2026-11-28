# Smart Village — Unified MQTT Protocol & Schema Specification
### Complete Hardware & Cloud Contract (Standard Standalone & LoRaWAN V2 Master-Node Architecture)

This document is the **single authoritative specification** for the MQTT communication contracts between **AWS IoT Core** and all field devices across the Smart Village Water Management System:
1. **Standard Standalone ESP32 Devices (V1)**: Single-controller setups directly controlling local relays and sensors over WiFi or 4G LTE.
2. **LoRaWAN / Point-to-Point LoRa Master-Node Devices (V2)**: Master Gateway ESP32 communicating with up to 8 remote LoRa receiver nodes over 865–867 MHz RF.

All MQTT topics use the `v1/{macAddress}/` prefix (where `{macAddress}` is the uppercase 12-character MAC address of the standalone device or master gateway, e.g. `AABBCCDDEEFF`). All payloads are strict JSON.

---

## 1. Network Topologies & Architectural Rules

### 1.1 Topologies

```
─────────────────────────────────────────────────────────────────────────────
Topology A: Standard Standalone Device (V1)
─────────────────────────────────────────────────────────────────────────────
[AWS IoT Core] ──MQTT over TLS (WiFi/4G)──> [Standalone ESP32 (AABBCCDDEEFF)]
                                                ├── GPIO Pins (e.g. 26: Motor, 27: Valve)
                                                └── Sensor Pin (e.g. 34: Ultrasonic Sensor)

─────────────────────────────────────────────────────────────────────────────
Topology B: Point-to-Point LoRa Master-Receiver Architecture (V2)
─────────────────────────────────────────────────────────────────────────────
[AWS IoT Core]
      │
      │ MQTT over TLS (WiFi / Cellular)
      ▼
[Master Gateway ESP32] (MacAddress: AABBCCDDEEFF)
   ├── Local Channels: Pin 0 (Motor), Local Valves 1..N (Relay boards), Pin 101 (Local Sump Sensor)
   │
   └── Point-to-Point LoRa Radio (865–867 MHz @ SF10, 125 kHz)
         │
         ├── P2P RF ──> [Remote LoRa Receiver 0x01: Hilltop Tank]
         │                 ├── Pins 1..10 (Up to 10 Output Channels: Valves/Motors)
         │                 └── Pins 101, 102 (Up to 2 Sensor Slots: e.g. Tank Level)
         │
         └── P2P RF ──> [Remote LoRa Receiver 0x02: Colony Tank]
                           ├── Pins 1..10 (Up to 10 Output Channels: Valves/Motors)
                           └── Pins 101, 102 (Up to 2 Sensor Slots: e.g. Tank Level)
─────────────────────────────────────────────────────────────────────────────
```

---

### 1.2 Core Architectural & Hardware Rules

1. **Point-to-Point LoRa (No LoRaWAN Network Server)**:
   - No LoRaWAN network server (ChirpStack, TTN), no OTAA join procedure, and no DevEUI on air.
   - Remote nodes are identified by a 16-bit hexadecimal string address (`nodeAddress`, e.g. `"0x01"`, `"0x02"`).
2. **Channel Mapping (`pin`)**:
   - **Standalone (V1)**: Uses physical ESP32 GPIO integers (e.g., `26`, `34`).
   - **Master Gateway (V2)**: Logical channel numbers:
     - `0` = local motor.
     - `1..N` = local valves contiguously mapped across relay boards (relay board 1 = 1–10, board 2 = 11–20, up to board 7 = 61–70).
     - `101` = local level sensor (Master Gateway board physically supports exactly 1 local sensor on pin 101; pin 102 does not exist on the Master Gateway board).
   - **Remote Receivers (V2)**: Logical channel numbers starting from `1`:
     - Outputs (valves/motors): Channels `1..32` (up to 10 physical outputs per receiver).
     - Sensors: Channels `101`, `102` (up to 2 sensor slots per receiver).
     - Unique addressing: Remote channels are uniquely referenced as a tuple: `(nodeAddress, pin)`.
3. **Mandatory `deviceType` on V2 Commands & Schedules**:
   - `LOCAL`: Sent without `targetNode` (or `targetNode: null`). Controls Master Gateway channels.
   - `REMOTE`: Must include `targetNode` (e.g. `"0x01"`). Controls remote LoRa receiver channels.
   - Standard standalone devices omit `deviceType`.
4. **Schedule Execution Model**:
   - The Master Gateway stores, manages, and executes all schedules (both local and remote) in its internal RTC scheduler.
   - Remote receivers have no RTC and do not store schedules. When a schedule fires, the Master Gateway transmits RF commands to the target receiver.
   - **Schedule Limit**: Maximum **3 active schedules** per channel across the entire system.
5. **Hardware Sizing Limits (V2)**:
   - **Max 8 LoRa receivers** per Master Gateway.
   - **Max 10 outputs + 2 sensor slots** per receiver.
   - **Motor Cardinality**: Max **1 motor** on Master Gateway (strictly on pin 0); at most **1 motor** per LoRa receiver (channels 1..32). Legacy standalone devices remain exempt.
   - **Max 80 remote outputs** total across all receivers under a Master Gateway.
   - **Max local valves**: $N = 10 \times \text{relayBoards}$ (where `relayBoards` is 1 to 7, supporting 10 to 70 local valves).
   - **Circuit Sync size limit**: $\le 4$ KB (4096 bytes UTF-8).
6. **Master Restart State Retention**:
   - On Master Gateway restart, local valves and motor restore prior operating state. A motor that was ON returns after 5 s (or after `onDelaySecs` in interlock mode). Remote receiver relays remain in their existing hardware state.
7. **Offline Detection & State Handling**:
   - When a Master Gateway or Standalone device misses heartbeats for **3 minutes** (or **15 minutes** for LoRa nodes), the backend marks the device `isOnline = false`.
   - When a Master Gateway disconnects, attached child node components transition to `STALE` so the UI flags communication disruption, but child nodes are governed by their own 15-minute LoRa heartbeat threshold per hardware spec A3.
   - **Actuator states are marked `STALE` (NOT `OFF`)**: Relays and motors are marked `STALE` in the database so the frontend displays an unconfirmed warning badge instead of a false "OFF" indicator.
   - Manual commands are rejected with an error while offline.
   - Hardware safety auto-off timers on the ESP ensure motors/valves auto-cut after `timeout` seconds even if connectivity drops.

---

## 2. 📥 Subscriptions: Messages RECEIVED by the Device (Cloud ➔ ESP)

The ESP device subscribes to these topics upon connecting to AWS IoT Core.

---

### 2.1 Manual Device Control
**Topic:** `v1/{macAddress}/cmd`

Used to manually turn a valve or motor ON or OFF.

#### Profile A: Standard Standalone Device (V1)
```json
{
  "type": "SET_STATE",
  "pin": 26,
  "state": 1,
  "timeout": 3600,
  "logId": 42
}
```

#### Profile B: V2 Master Local Actuator
```json
{
  "type": "SET_STATE",
  "deviceType": "LOCAL",
  "pin": 0,
  "state": 1,
  "timeout": 1800,
  "logId": 42
}
```

#### Profile C: V2 Remote LoRa Receiver Actuator
```json
{
  "type": "SET_STATE",
  "deviceType": "REMOTE",
  "targetNode": "0x01",
  "pin": 1,
  "state": 1,
  "timeout": 1800,
  "logId": 43
}
```

#### Field Specifications:
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `type` | String | Yes | Always `"SET_STATE"` |
| `deviceType` | String | V2 Only | `"LOCAL"` (Master channel) or `"REMOTE"` (LoRa receiver channel). Omitted on V1. |
| `targetNode` | String | Conditional | Receiver node address (e.g. `"0x01"`). Required when `deviceType` is `"REMOTE"`. Forbidden when `deviceType` is `"LOCAL"`. |
| `pin` | Integer | Yes | Target channel: Standalone GPIO (e.g. 26), Master Local (0..N), Remote LoRa (1..32). |
| `state` | Integer | Yes | `1` (ON) or `0` (OFF). |
| `timeout` | Integer | Optional | Hardware safety timer in seconds (`0` = no auto-off; e.g. `1800` = 30 minutes). |
| `logId` | Long | Yes | Unique database trigger ID. Must be echoed back in the command ACK. |

---

### 2.2 Dynamic Circuit Configuration Sync (V2 Master Gateway Only)
**Topic:** `v1/{masterMacAddress}/circuit/sync`

Pushed to the Master Gateway during initial provisioning or admin full sync (`DeviceRecoveryService`) and whenever administrators configure channels or pair receivers. The Gateway persists this configuration in Non-Volatile Storage (NVS). On standard network reconnects, circuit sync is skipped to conserve GSM cellular data unless pending changes exist.
**Payload Cap**: Must not exceed **4 KB (4096 bytes UTF-8)** per hardware spec A5.

> [!NOTE]
> Master Gateway local sensor pin is strictly pin 101 only (max 1 local sensor). Pin 102 does not exist physically on the Master Gateway board and will be rejected with `INVALID_LOCAL_PIN` if sent in `localPins`. Remote child nodes support pins 101 and 102 under `sensors`.

```json
{
  "version": 1,
  "localPins": [
    { "pin": 0, "type": "MOTOR" },
    { "pin": 1, "type": "VALVE" },
    { "pin": 2, "type": "VALVE" }
  ],
  "childNodes": [
    {
      "node": "0x01",
      "outputs": [
        { "pin": 1, "type": "VALVE" },
        { "pin": 2, "type": "MOTOR" }
      ],
      "sensors": [
        { "pin": 101, "type": "LEVEL" }
      ]
    },
    {
      "node": "0x02",
      "outputs": [
        { "pin": 1, "type": "VALVE" }
      ],
      "sensors": [
        { "pin": 101, "type": "LEVEL" },
        { "pin": 102, "type": "LEVEL" }
      ]
    }
  ]
}
```

---

### 2.3 Schedule Sync
**Topic:** `v1/{macAddress}/schedules`

Pushes full schedule lists for a specific channel. The device overwrites its local NVM store for that channel. Maximum **3 schedules per channel**.

#### Profile A: Standard Standalone Device (V1)
```json
{
  "type": "SCHEDULE_SYNC",
  "pin": 26,
  "schedules": [
    {
      "scheduleId": 12,
      "days": [1, 3, 5],
      "startTime": "06:00",
      "endTime": "07:30",
      "durationMins": 90
    }
  ]
}
```

#### Profile B: V2 Master Local Channel
```json
{
  "type": "SCHEDULE_SYNC",
  "deviceType": "LOCAL",
  "pin": 1,
  "schedules": [
    {
      "scheduleId": 14,
      "days": [2, 4, 6],
      "startTime": "07:00",
      "endTime": "08:00",
      "durationMins": 60
    }
  ]
}
```

#### Profile C: V2 Remote LoRa Receiver Channel
```json
{
  "type": "SCHEDULE_SYNC",
  "deviceType": "REMOTE",
  "targetNode": "0x01",
  "pin": 1,
  "schedules": [
    {
      "scheduleId": 15,
      "days": [1, 2, 3, 4, 5, 6, 7],
      "startTime": "05:30",
      "endTime": "06:15",
      "durationMins": 45
    }
  ]
}
```

*Days format: `1` = Monday, `2` = Tuesday, ..., `7` = Sunday.*

---

### 2.4 Schedule Deletion
**Topic:** `v1/{macAddress}/schedules/del`

Instructs the device to remove a specific schedule by ID from internal storage.

#### Profile A: Standard Standalone Device (V1) & V2 Local Master
```json
{
  "type": "SCHEDULE_DELETE",
  "scheduleId": 14
}
```

#### Profile B: V2 Remote LoRa Node
```json
{
  "type": "SCHEDULE_DELETE",
  "scheduleId": 15,
  "nodeAddress": "0x01"
}
```

---

### 2.5 Time Synchronization
**Topic:** `v1/{macAddress}/timesync`

Pushes current UTC epoch seconds to keep the device's Real-Time Clock (RTC) accurate for schedule execution.

```json
{
  "type": "TIME_SYNC",
  "epoch": 1709300000
}
```

---

### 2.6 Motor Automation Sync
**Topic:** `v1/{macAddress}/automation`

Pushes autonomous edge logic rules for motor control.

#### Profile A: Standard Standalone Device (V1 Level Mode)
```json
{
  "type": "AUTO_SET",
  "motorPin": 26,
  "sensorPin": 34,
  "minLevel": 20.0,
  "maxLevel": 85.0,
  "isActive": true
}
```

#### Profile B: V2 LoRaWAN Cross-Node Tank Level Mode
Supports local or remote sensor cut-offs:
```json
{
  "type": "AUTO_SET",
  "motorNode": "LOCAL",
  "motorPin": 0,
  "sensorNode": "0x01",
  "sensorPin": 101,
  "minLevel": 20.0,
  "maxLevel": 85.0,
  "isActive": true
}
```

#### Profile C: V2 Valve Interlock Mode (Hydraulic Protection)
Controls motor-valve sequencing. In this mode, **sensor fields are completely omitted**:
```json
{
  "type": "AUTO_SET",
  "mode": "VALVE_INTERLOCK",
  "motorNode": "LOCAL",
  "motorPin": 0,
  "valves": [
    { "node": "LOCAL", "pin": 1 },
    { "node": "0x01", "pin": 2 }
  ],
  "onDelaySecs": 5,
  "offLeadSecs": 5,
  "isActive": true
}
```

#### Interlock Operation Sequence:
- **Motor Start**: Valves open first $\rightarrow$ wait `onDelaySecs` (0–600 s, default 5) $\rightarrow$ motor starts.
- **Motor Stop**: Motor stops first $\rightarrow$ wait `offLeadSecs` (0–15 s, default 5) $\rightarrow$ valves close.
- **Safety**: Motor start is blocked (`INTERLOCK_NO_VALVE_OPEN`) if no linked valve is confirmed open.

---
---

## 3. 📤 Publications: Messages SENT by the Device (ESP ➔ Cloud)

---

### 3.1 Command Acknowledgment (ACK)
**Topic:** `v1/{macAddress}/ack`

Published immediately after receiving and executing a `cmd` message.

> **Note on Confirmation Semantics**: A local `SUCCESS` ACK confirms that the physical relay board echoed/confirmed the write; it does not merely mean the command was dispatched.

#### Payload A: SUCCESS ACK (V1 Standalone)
```json
{
  "logId": 42,
  "action": "ON",
  "epochSecs": 1709300050
}
```

#### Payload B: SUCCESS ACK (V2 Local or Remote)
```json
{
  "logId": 43,
  "action": "ON",
  "status": "SUCCESS",
  "epochSecs": 1709300050,
  "deviceType": "REMOTE",
  "nodeAddress": "0x01"
}
```

#### Payload C: FAILED ACK (Local or Remote)
```json
{
  "logId": 43,
  "action": "ON",
  "status": "FAILED",
  "reason": "SUPERSEDED",
  "epochSecs": 1709300050,
  "deviceType": "REMOTE",
  "nodeAddress": "0x01"
}
```

#### Recognized FAILED Reason Codes:
| Reason Code | Meaning |
| :--- | :--- |
| `NODE_NO_ACK` | Remote receiver did not answer after 3 RF attempts |
| `NODE_REJECTED` | Receiver answered but relay board rejected command |
| `RELAY_BOARD_NO_REPLY` | Local relay board did not echo the write (manual gets FAILED ack & alert; auto retries every 5s with 1 alert/channel) |
| `RADIO_TX_FAILED` | Gateway LoRa radio failed to transmit |
| `GATEWAY_UNREACHABLE` | Gateway RS485 communication failure |
| `GATEWAY_BUSY` | Radio queue full; retry later |
| `SUPERSEDED` | Held manual command was replaced by a newer command for the same channel |
| `UNKNOWN_NODE` | Receiver node address not found in circuit configuration |
| `MASTER_SLOTS_FULL` | Master gateway maximum tracked channels reached |
| `INVALID_PIN` | Channel out of valid range (Local 0..N, Remote 1..32) |
| `INVALID_REQUEST` | Malformed command parameters |
| `INTERLOCK_NO_VALVE_OPEN` | Motor rejected because no linked valve is open |
| `MISSING_DEVICE_TYPE` | `deviceType` parameter missing |
| `DEVICE_TYPE_MISMATCH` | `LOCAL` with `targetNode`, or `REMOTE` without `targetNode` |
| `INVALID_TARGET_NODE` | Malformed target node address |

---

### 3.2 Schedule Sync Acknowledgment (ACK)
**Topic:** `v1/{macAddress}/schedules/ack`

Published after schedules are saved to NVM.

```json
{
  "pin": 1,
  "deviceType": "REMOTE",
  "nodeAddress": "0x01",
  "status": "SUCCESS"
}
```
*On failure: `"status": "ERROR"` with `reason` (`TOO_MANY_SCHEDULES`, `INVALID_PIN`, `UNKNOWN_NODE`, `INVALID_TIME`, `MASTER_SLOTS_FULL`).*

---

### 3.3 Schedule Deletion Acknowledgment (ACK)
**Topic:** `v1/{macAddress}/schedules/del/ack`

```json
{
  "scheduleId": 15,
  "status": "SUCCESS",
  "nodeAddress": "0x01"
}
```
*On failure: `"status": "ERROR"` with `reason: "NOT_FOUND"`.*

---

### 3.4 Motor Automation Acknowledgment (ACK)
**Topic:** `v1/{macAddress}/automation/ack`

```json
{
  "motorNode": "LOCAL",
  "motorPin": 0,
  "status": "SUCCESS"
}
```
*On failure: `"status": "ERROR"` with `reason` (`INVALID_MOTOR`, `UNKNOWN_MODE`, `INVALID_SENSOR`, `INVALID_LEVELS`, `INVALID_DELAY`, `INVALID_VALVES`, `RULES_FULL`).*

---

### 3.5 Circuit Sync Acknowledgment (ACK - V2 Only)
**Topic:** `v1/{masterMacAddress}/circuit/ack`

```json
{
  "version": 3,
  "status": "SUCCESS"
}
```
*On failure: `"status": "ERROR"` with `reason` (`INVALID_LOCAL_PIN`, `INVALID_NODE_ADDRESS`, `DUPLICATE_NODE`, `TOO_MANY_NODES`, `TOO_MANY_PINS`, `INVALID_PIN`, `INVALID_PAYLOAD`, `PAYLOAD_TOO_LARGE`, `STORAGE_FAILED`). (`INVALID_PAYLOAD` indicates missing or wrongly typed fields in the circuit config).*

---

### 3.6 Autonomous & Event Notifications
**Topic:** `v1/{macAddress}/event`

Published when an autonomous action, scheduled cycle, or safety cut-off changes a channel's state.

#### Payload A: Scheduled Trigger (`type: "SCHEDULED"`)
```json
{
  "type": "SCHEDULED",
  "pin": 1,
  "action": "ON",
  "scheduleId": 14,
  "epochSecs": 1709300000,
  "deviceType": "REMOTE",
  "nodeAddress": "0x01"
}
```

#### Payload B: Autonomous Automation Trigger (`type: "AUTO"`)
```json
{
  "type": "AUTO",
  "pin": 0,
  "action": "ON",
  "epochSecs": 1709300000,
  "deviceType": "LOCAL"
}
```

#### Payload C: Safety Cut-off (`type: "AUTO_CUTOFF"`)
```json
{
  "type": "AUTO_CUTOFF",
  "pin": 0,
  "action": "OFF",
  "reason": "REMOTE_TANK_MAX_LEVEL_REACHED",
  "sensorNode": "0x01",
  "epochSecs": 1709300050,
  "deviceType": "LOCAL"
}
```
*(Common cut-off reasons: `MAX_LEVEL_REACHED` (Master's local sensor 101 reached max level), `REMOTE_TANK_MAX_LEVEL_REACHED` (Remote LoRa receiver tank sensor reached max level), `REMOTE_SENSOR_STALE`, `TIMEOUT_REACHED`, `DRY_RUN_PROTECTION`).*

---

### 3.7 Heartbeat (Device Status)
**Topic:** `v1/{macAddress}/status`

Published every **60 seconds**.

#### Profile A: Standard Standalone Device (V1)
```json
{
  "online": true,
  "epochSecs": 1709300000,
  "batteryPercentage": 85.5
}
```

#### Profile B: V2 Master Gateway (with Pin State Snapshot & LoRa Receiver Health Array)
```json
{
  "online": true,
  "epoch": 1732185600,
  "battery": 98.5,
  "pins": [
    { "pin": 0, "state": 1 },
    { "pin": 1, "state": 0 }
  ],
  "nodes": [
    {
      "node": "0x01",
      "online": true,
      "rssi": -65,
      "snr": 9.5,
      "battery": 87.0,
      "pins": [
        { "pin": 1, "state": 1 },
        { "pin": 2, "state": 0 }
      ]
    },
    {
      "node": "0x02",
      "online": false,
      "lastHeardEpoch": 1709298000,
      "battery": 88.5,
      "rssi": -85,
      "snr": 7.1
    }
  ]
}
```

> [!NOTE]
> - Root `pins[]` reports confirmed physical states for local master motor (`pin: 0`) and local valves (`pin: 1..N`).
> - `nodes[].pins[]` reports confirmed physical states for remote receiver output channels (`pin: 1..32`).
> - `state`: `1` = ON, `0` = OFF.
> - On reconnect and periodic heartbeats, these pin states are derived from ESP EEPROM memory and immediately restore confirmed `ON`/`OFF` states in the database, eliminating the intermediate `UNKNOWN` state window.
> - Aliases supported by backend ingestion: `"epoch"` / `"epochSecs"`, `"battery"` / `"batteryPercentage"`, `"node"` / `"nodeAddress"`.

---

### 3.8 Sensor Level Telemetry
**Topic:** `v1/{macAddress}/sensor`

Published when water level sensor readings are taken (every 30–60 seconds, or on level delta $\ge 2\%$).

#### Profile A: Standard Standalone Device (V1)
```json
{
  "sensorPin": 34,
  "level": 72.5,
  "epochSecs": 1709300000
}
```

#### Profile B: V2 Local Sump Sensor
```json
{
  "deviceType": "LOCAL",
  "sensorPin": 101,
  "level": 92.0,
  "epochSecs": 1709300000
}
```

#### Profile C: V2 Remote LoRa Tank Sensor
```json
{
  "deviceType": "REMOTE",
  "nodeAddress": "0x01",
  "sensorPin": 101,
  "level": 78.5,
  "batteryPercentage": 94.0,
  "rssi": -72,
  "snr": 9.4,
  "epochSecs": 1709300000
}
```

---

### 3.9 Alerts & Warnings (V2 Master Gateway Only)
**Topic:** `v1/{masterMacAddress}/alerts`

Published by the Master Gateway for non-blocking errors, radio degradation, empty NVM, and rejected requests.

#### Payload A: Standard Alert
```json
{
  "alert": "LORA_COMMAND_FAILED",
  "details": "Node 0x01 did not answer after 3 attempts",
  "timestamp": 1709300050
}
```

#### Payload B: Empty / Uninitialized NVM Alert
```json
{
  "alert": "NVM_EMPTY",
  "details": "no circuit config stored",
  "timestamp": 1709300050
}
```
*Published on every MQTT connect if the master has no valid circuit config stored (new or wiped board). Repeated until a `circuit/sync` is received and saved. The cloud backend answers `NVM_EMPTY` with a full state recovery push: `circuit/sync`, all schedules, and all automation rules.*

*Alert Types: `LORA_COMMAND_FAILED`, `LORA_SCHEDULE_FAILED`, `LORA_UNKNOWN_NODE`, `LORA_SLOTS_FULL`, `LORA_QUEUE_FULL`, `RELAY_BOARD_NO_REPLY`, `NVM_EMPTY`.*

---

## 4. ⚠️ Offline Behavior & Hardware Safety Logic

When a Master Gateway or Standalone ESP goes offline:

1. **Heartbeat Sweeper (`OfflineSweeperService`)**:
   - Sweeper runs every **60 seconds**.
   - If no heartbeat is received within **3 minutes** (standard threshold), the unit is marked `isOnline = false`.
   - For remote LoRa receivers, if no frame is received within **15 minutes** (hardware spec A3), the receiver is marked offline. When a Master Gateway drops, child node components transition to `STALE` without prematurely forcing the child node offline before its 15-minute window expires.
2. **Component State Marked `STALE` (NOT `OFF`)**:
   - The backend runs `UPDATE esp_components SET current_state = 'STALE' WHERE esp_id = :espId`.
   - **Critical Safety Rationale**: The cloud does **not** assume motors or valves turned off when communication was lost. Setting them to `OFF` would give operators a false sense of security that water pumps stopped, when in reality machinery might still be energised in the field.
   - The frontend UI displays a distinct amber warning badge indicating the state is unconfirmed.
3. **Command Rejection**:
   - Any attempt by operators to send manual commands while the device is offline is rejected immediately with HTTP 409 Conflict (`ConflictException("Device is offline. Cannot accept commands.")`).
4. **Hardware Safety Auto-Off (Edge Protection)**:
   - Each command carries a `timeout` in seconds. If connectivity is lost during an ON state, the ESP's local hardware timer automatically switches the pin OFF once the timeout duration elapses.
5. **Reconnection Recovery (Differential State Push & NVM Flash Protection)**:
   - When the device reconnects after network loss or power interruption, the backend executes `DeviceRecoveryService.pushDifferentialStateToDevice`:
     - **Time Sync (`time/sync`)**: Sent immediately to correct RTC drift.
     - **Differential Push Only**: Only schedules and automation rules in `PENDING_SYNC` status (modified or deleted while offline) are pushed.
     - **Circuit Sync & Unchanged Rules Skipped**: Skipped on reconnect. This prevents premature wear-and-tear on ESP SPI NOR Flash (~100k write cycles) in areas with frequent rural power cuts (5–15 cuts/day), while saving GSM cellular data and eliminating 25-second MQTT saturation for up to 80 channels.
     - **Safety Net 1 (Admin Manual Full Sync)**: Admin manual full sync remains available via `POST /api/admin/devices/{id}/sync` when provisioning new boards.
     - **Safety Net 2 (Firmware Empty NVM Alert & Full Sync)**: If ESP firmware boots with an uninitialized, wiped, or corrupted NVS partition, it emits `v1/{mac}/alerts` with `alert: "NVM_EMPTY"` (`details: "no circuit config stored"`). The backend immediately answers with a full state recovery push (`circuit/sync`, all schedules, and all automation rules).
6. **Post-Reconnection State Discovery**:
   - Heartbeat frames (`v1/{mac}/status`) contain `pins[]` and `nodes[].pins[]` reflecting physical hardware states from ESP EEPROM, immediately restoring confirmed `ON` or `OFF` states in the database without any intermediate `UNKNOWN` ambiguity.
   - Any transitions occurring during outages emit `AUTO_CUTOFF` or `SCHEDULED` events on `v1/{mac}/event`.
   - Late manual ACKs or subsequent triggers confirm real-time states as execution proceeds.
   - For complete details, see [`docs/DEVICE_OFFLINE_AND_FAILSAFE_SPECIFICATION.md`](file:///home/ubuntu/antigravity-workspace/docs/DEVICE_OFFLINE_AND_FAILSAFE_SPECIFICATION.md).
