# Smart Village Water Management — Point-to-Point LoRa & Dynamic Circuit API Reference

This document outlines all REST API additions and enhancements required to support the **Point-to-Point LoRa Master-Node Architecture** and **Dynamic Circuit Channel Mapping**, while maintaining **100% backward compatibility** with all existing frontend applications and standalone devices.

> **Note on Naming & Compatibility:** The database enum `NodeType.LORAWAN_NODE` and identifier `loraDevEui` are retained internally in Java code and database migrations for zero-downtime backward compatibility, operating as a 16-bit Point-to-Point LoRa node on the air.

---

## 1. Architectural Summary & Compatibility Contract

### 1.1 Device Relationship
- **Master Gateway (`MASTER_GATEWAY`)**: Connects to AWS IoT Core over Cellular/WiFi. Has its own local GPIO pins and houses the LoRa transceiver.
- **Child LoRa Node (`LORAWAN_NODE`)**: Deployed at a remote tank or distant valve. Communicates with Cloud only through its parent Master Gateway.
- **Standalone Device (`STANDALONE`)**: Legacy single ESP32 controller with direct local GPIO pins (100% unchanged).

### 1.2 Backward Compatibility Guarantee
1. **Existing Mobile / Web App Calls**: All existing endpoints (`/api/app/control/toggle`, `/api/app/dashboard`, `/api/app/components`, etc.) accept the exact same query parameters and JSON bodies.
2. **Existing Device Registration**: Calling `POST /api/admin/devices` without `nodeType` defaults to `nodeType = STANDALONE`.
3. **Automatic Promotion**: Pairing a child node via `POST /api/admin/devices/{masterEspId}/nodes` automatically promotes a `STANDALONE` device to `MASTER_GATEWAY`.
4. **Existing Component Registration**: Calling `POST /api/admin/devices/{espId}/components` without circuit fields defaults to `interfaceType = LOCAL_GPIO`.

### 1.3 Multi-Master & Multi-Receiver Architecture in a Village
In villages with multiple pumps, sumps, and distribution zones, multiple Master Gateways and receivers operate concurrently in the same area:
1. **Cloud & MQTT Isolation**: Each Master Gateway connects independently to AWS IoT Core using its unique hardware MAC / Client ID (e.g. `48DBD616A398`) over cellular/WiFi. All commands, telemetry, and schedules route through device-specific topics: `v1/{masterMac}/cmd`, `v1/{masterMac}/status`, etc.
2. **LoRa RF Air Interface**: All Master Gateways and receivers operate on the fixed Indian ISM band frequency (`865.00 MHz`).
3. **Receiver Addressing (DIP Switches 1–3)**: Each receiver board has hardware DIP switches 1–3 setting its compact network address from `0x01` to `0x08`. Up to 8 receivers can be paired under a single Master Gateway.
4. **Packet Addressing & Acceptance**: When a Master Gateway transmits an actuation command over LoRa, the RF packet includes the destination `targetNode` byte (e.g. `0x01`). Every receiver in radio range receives the packet header, but **only the receiver whose physical DIP switch matches the destination address executes the relay and returns a LoRa ACK**. Other receivers disregard the packet.
5. **Master Ingestion & Telemetry Filtering**: When a receiver sends periodic sensor or battery telemetry over LoRa, its paired Master Gateway captures the packet and forwards it to the cloud under its MQTT status/sensor topic (`v1/{masterMac}/status`, `v1/{masterMac}/sensor`).

---

## 2. API Endpoints Overview

| Category | Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `POST` | `/api/admin/devices` | `SUPER_ADMIN` | Register a new device with `nodeType` (`MASTER_GATEWAY` or `STANDALONE`) |
| **Admin** | `POST` | `/api/admin/devices/{masterEspId}/nodes` | `SUPER_ADMIN` | Pair a new remote LoRa child node under a Master |
| **Admin** | `GET` | `/api/admin/devices/{masterEspId}/nodes` | `ADMIN`, `SUPER_ADMIN` | List all child nodes and radio health under a Master |
| **Admin** | `PUT` | `/api/admin/devices/{masterEspId}/nodes/{nodeEspId}` | `SUPER_ADMIN` | Update child node LoRa address or frequency |
| **Admin** | `DELETE`| `/api/admin/devices/{masterEspId}/nodes/{nodeEspId}` | `SUPER_ADMIN` | Delete child node and unpair |
| **Admin** | `POST` | `/api/admin/devices/{espId}/components` | `ADMIN`, `SUPER_ADMIN` | Add component with sizing validation & LoRa interface |
| **Admin** | `PUT` | `/api/admin/devices/{espId}/components/{compId}` | `ADMIN`, `SUPER_ADMIN` | Update component interface & channel mapping |
| **Admin** | `DELETE`| `/api/admin/devices/{espId}/components/{compId}` | `ADMIN`, `SUPER_ADMIN` | Delete component |
| **Admin** | `PUT` | `/api/admin/devices/{id}` | `SUPER_ADMIN` | Update device metadata, `nodeType`, and relay boards (1..7) |
| **Customer**| `PUT` | `/api/customer/devices/motor-settings/interlock` | `ADMIN`, `SUPER_ADMIN` | Configure motor-valve sequencing interlock |
| **Customer**| `GET` | `/api/customer/devices/motor-settings` | `USER`, `ADMIN`, `SUPER_ADMIN` | Get active motor settings (Level or Valve Interlock) |
| **Customer**| `PUT` | `/api/customer/devices/motor-settings` | `USER`, `ADMIN`, `SUPER_ADMIN` | Configure tank level automation thresholds |
| **App** | `POST` | `/api/app/control/toggle` | `USER`, `ADMIN`, `SUPER_ADMIN` | Toggles local or remote valve; backend handles routing |
| **App** | `GET` | `/api/app/dashboard` | `USER`, `ADMIN`, `SUPER_ADMIN` | Returns customer dashboard enriched with node type |
| **App** | `GET` | `/api/app/components` | `USER`, `ADMIN`, `SUPER_ADMIN` | Returns accessible components enriched with interface type |

---

## 3. Super Admin APIs (`/api/admin`)

### 3.0 Register a New Master Gateway or Standalone Device
Registers a primary controller in AWS IoT Core and the database.

- **Method:** `POST`
- **URL:** `/api/admin/devices`
- **Auth:** `SUPER_ADMIN`
- **Query Parameter:** `ownerId` (UUID of the Customer Admin)

#### Request Body (`DeviceRequest`):
```json
{
  "macAddress": "48DBD616A398",
  "displayName": "Village Main Water Station",
  "nodeType": "MASTER_GATEWAY",
  "relayBoards": 1,
  "fwVersion": "2.0.0",
  "simCardNumber": "9876543210",
  "networkProvider": "Jio",
  "planExpiry": "2027-01-15",
  "isActive": true
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `macAddress` | String | Yes | 12-character hex MAC address without colons (e.g. `48DBD616A398`) |
| `displayName` | String | Yes | Human-readable name for field technicians and dashboards |
| `nodeType` | Enum | No | `MASTER_GATEWAY` or `STANDALONE`. Defaults to `STANDALONE` if omitted for legacy backward compatibility. |
| `relayBoards` | Integer | No | Number of 10-channel relay expansion boards fitted (1..7, default 1). Governs local valve pin ceiling ($10 \times \text{relayBoards}$). |
| `fwVersion` | String | No | Firmware version on the board |
| `simCardNumber` | String | No | Installed 4G SIM phone number |
| `networkProvider` | String | No | Telecom provider name (e.g., `Jio`, `Airtel`) |
| `planExpiry` | LocalDate | No | Data plan expiry date (`YYYY-MM-DD`) |
| `isActive` | Boolean | No | Operational status (defaults to `true`) |

---

### 3.1 Register a LoRa Child Node under a Master
Pairs a new remote solar-powered tank unit with an existing Master Gateway.

- **Method:** `POST`
- **URL:** `/api/admin/devices/{masterEspId}/nodes`
- **Auth:** `SUPER_ADMIN`

#### Request Body (`ChildNodeRequest`):
```json
{
  "espId": "LORA-TANK-01",
  "displayName": "Hilltop Water Reservoir Node",
  "loraDevEui": "70B3D57ED0064F12",
  "loraShortAddress": "0x01",
  "loraFrequencyMhz": 865.20,
  "fwVersion": "1.0.0"
}
```

#### Field Specifications:
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `espId` | String | No | Unique hardware ID. Auto-generated as `LORA-XXXXXXXX` if omitted |
| `displayName` | String | Yes | Human-readable name for field technicians and dashboards |
| `loraDevEui` | String | No | Optional 16-hex character factory identifier. Not required for P2P DIP-switch receivers (`0x01`–`0x08`) |
| `loraShortAddress` | String | Yes | 1 to 2 byte compact network address matching DIP switch setting (`0x01`–`0x08`). Accepts `"0x01"` or plain `"1"`. The backend automatically canonicalizes this to `0x%02X` format and performs resilient matching. |
| `loraFrequencyMhz` | Double | No | Fixed operating frequency (`865.00` MHz Indian ISM band, hardcoded in firmware) |
| `fwVersion` | String | No | Firmware version on the node |

#### Response (`200 OK` - `DeviceResponse`):
```json
{
  "espId": "LORA-TANK-01",
  "displayName": "Hilltop Water Reservoir Node",
  "nodeType": "LORAWAN_NODE",
  "parentEspId": "ESP-MASTER-01",
  "parentDisplayName": "Village Pump House",
  "loraDevEui": "70B3D57ED0064F12",
  "loraShortAddress": "0x01",
  "loraFrequencyMhz": 865.20,
  "isOnline": false,
  "signalRssi": null,
  "signalSnr": null,
  "batteryPercentage": null,
  "isActive": true,
  "createdAt": "2026-09-21T10:15:30"
}
```

---

### 3.2 Get Child Nodes under a Master
Lists all remote LoRa nodes associated with a Master Gateway, including live radio link health and battery status.

- **Method:** `GET`
- **URL:** `/api/admin/devices/{masterEspId}/nodes`
- **Auth:** `SUPER_ADMIN`

#### Response (`200 OK` - `List<DeviceResponse>`):
```json
[
  {
    "espId": "LORA-TANK-01",
    "displayName": "Hilltop Water Reservoir Node",
    "nodeType": "LORAWAN_NODE",
    "parentEspId": "ESP-MASTER-01",
    "loraDevEui": "70B3D57ED0064F12",
    "loraShortAddress": "0x01",
    "loraFrequencyMhz": 865.20,
    "isOnline": true,
    "signalRssi": -72,
    "signalSnr": 9.4,
    "batteryPercentage": 94.5,
    "lastHeartbeat": "2026-09-21T11:45:00",
    "isActive": true,
    "componentCount": 2
  }
]
```

---

### 3.3 Update Component Details (Interface & Channel Mapping)
Updates an existing component's configuration (name, GPIO pin/channel, interface type, or active status).

- **Method:** `PUT`
- **URL:** `/api/admin/devices/{espId}/components/{compId}`
- **Auth:** `ADMIN` or `SUPER_ADMIN`

#### Request Body (`ComponentRequest`):
```json
{
  "name": "Hilltop Tank Inlet Valve",
  "type": "VALVE",
  "gpioPin": 2,
  "interfaceType": "LORAWAN",
  "installedArea": "Hilltop Water Reservoir",
  "isActive": true
}
```

#### Response (`200 OK` - `ComponentResponse`):
```json
{
  "componentId": 3,
  "name": "Hilltop Tank Inlet Valve",
  "type": "VALVE",
  "interfaceType": "LORAWAN",
  "gpioPin": 2,
  "installedArea": "Hilltop Water Reservoir",
  "currentState": "OFF",
  "isActive": true
}
```

---

### 3.4 Add Component to Device
Adds a valve, motor, or sensor to either a Master Gateway (local GPIO) or a remote LoRa Child Node.

- **Method:** `POST`
- **URL:** `/api/admin/devices/{espId}/components`
- **Auth:** `ADMIN` or `SUPER_ADMIN`

#### Sizing & Cardinality Validation Rules:
- **Master Gateway (`MASTER_GATEWAY`)**:
  - **Motor**: Maximum **1 motor**, strictly assigned to **pin `0`**.
  - **Valves**: Local valve pins must be within `1` and $10 \times \text{relayBoards}$ (where `relayBoards` is 1..7, supporting 10..70 local valves).
  - **Sensors**: Local sensor slot assigned to **pin `101` only** (Master Gateway board physically supports exactly 1 local sensor on pin 101; pin 102 does not exist on the Master Gateway board).
- **LoRaWAN Receiver Node (`LORAWAN_NODE`)**:
  - **Motor**: At most **1 motor** (pins `1..32`).
  - **Outputs**: Total outputs (valves + motor) capped at **10 channels** per receiver.
  - **Sensors**: Up to **2 sensor slots** (pins `101`, `102`).
  - **Cluster Ceiling**: Total remote outputs across all receivers under a Master Gateway cannot exceed **80**.
- **Standalone Device (`STANDALONE`)**:
  - Legacy pin mapping with no LoRa cardinality limits (100% backward compatible).

#### Request Body (`ComponentRequest`):
```json
{
  "name": "Hilltop Tank Inlet Valve",
  "type": "VALVE",
  "gpioPin": 1,
  "interfaceType": "LORAWAN",
  "installedArea": "Hilltop Water Reservoir",
  "isActive": true
}
```
*(Note: If `interfaceType` is omitted, it automatically defaults to `LOCAL_GPIO` for master/standalone devices, or `LORAWAN` if adding to a child node).*

---

### 3.5 Update Device Configuration & Relay Expansion Boards
Updates device metadata including display name and fitted relay expansion boards.

- **Method:** `PUT`
- **URL:** `/api/admin/devices/{espId}`
- **Auth:** `SUPER_ADMIN`

#### Request Body (`DeviceRequest`):
```json
{
  "displayName": "Village Main Water Station",
  "nodeType": "MASTER_GATEWAY",
  "relayBoards": 2,
  "isActive": true
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `displayName` | String | No | Custom friendly device name |
| `nodeType` | Enum | No | `MASTER_GATEWAY` or `STANDALONE`. Allows promoting an existing standalone board to a Master Gateway. |
| `relayBoards` | Integer | No | Number of 10-channel relay expansion boards fitted (1..7, default 1). Governs local valve capacity (e.g. 1 board = 10 valves, 2 boards = 20 valves). Local valves configured must remain $\le 10 \times \text{relayBoards}$. |
| `isActive` | Boolean | No | Operational status |

---

## 4. Customer Automation APIs (`/api/customer`)

### 4.1 Configure Motor Valve Interlock Sequencing
Configures edge hydraulic safety interlock rules. Opening valves before motor start and closing valves after motor stop prevents pipe bursts and motor burnout.

- **Method:** `PUT`
- **URL:** `/api/customer/devices/motor-settings/interlock`
- **Auth:** `ADMIN` or `SUPER_ADMIN` *(Standard `USER` is strictly forbidden)*

#### Request Body (`MotorInterlockRequest`):
```json
{
  "motorId": 1,
  "valveIds": [2, 3],
  "onDelaySecs": 5,
  "offLeadSecs": 5
}
```

| Field | Type | Required | Description / Validation |
| :--- | :--- | :--- | :--- |
| `motorId` | Integer | Yes | Component ID of the motor. Must be `type = MOTOR`. |
| `valveIds` | List<Integer> | Yes | 1 to 16 component IDs of valves to interlock. All must be `type = VALVE` and belong to the same cluster. |
| `onDelaySecs` | Integer | No | Delay in seconds between valves opening and motor start (0..600, default 5). |
| `offLeadSecs` | Integer | No | Lead time in seconds between motor stop and valves closing (0..15, default 5). |

*(Note: Calling this endpoint automatically sets `mode = "VALVE_INTERLOCK"`, links the specified valves, clears any previous tank level thresholds, and synchronizes the rule to the ESP via `v1/{mac}/automation`).*

#### Response (`200 OK`):
```text
Motor interlock settings updated
```

---

### 4.2 Get Motor Automation Settings
Retrieves active automation settings for a motor, showing whether it is governed by tank level or valve interlock.

- **Method:** `GET`
- **URL:** `/api/customer/devices/motor-settings?motorId={id}`
- **Auth:** `USER`, `ADMIN`, or `SUPER_ADMIN` (user must have access to the motor's device)

#### Response (`200 OK` - `MotorSettingsResponse`):
```json
{
  "motorId": 1,
  "mode": "VALVE_INTERLOCK",
  "sensorId": null,
  "minLevel": null,
  "maxLevel": null,
  "linkedValveIds": [2, 3],
  "onDelaySecs": 5,
  "offLeadSecs": 5,
  "active": true,
  "syncStatus": "SYNCED",
  "lastSyncedAt": "2026-11-21T13:45:00"
}
```

---

### 4.3 Configure Tank Level Automation Thresholds
Configures tank level trigger thresholds for automatic motor on/off.

- **Method:** `PUT`
- **URL:** `/api/customer/devices/motor-settings?motorId={mId}&sensorId={sId}&min={min}&max={max}`
- **Auth:** `USER`, `ADMIN`, or `SUPER_ADMIN` (user must have `canControlValves` permission and device access)

*(Note: Calling this endpoint sets `mode = "LEVEL"`, clears any previously linked interlock valves, and synchronizes the rule to the ESP via `v1/{mac}/automation`).*

#### Response (`200 OK`):
```text
Motor settings updated
```

---

## 5. Customer & Mobile App APIs (`/api/app`)

### 5.1 Toggle Component (Manual ON/OFF)
**Zero changes required from mobile client.**

- **Method:** `POST`
- **URL:** `/api/app/control/toggle?componentId=3&action=ON&duration=30`
- **Auth:** `ADMIN` or `USER` (with `canControlValves` permission)

#### Backend Execution Flow:
1. Backend resolves `Component #3`.
2. Detects `Component #3` belongs to `LORA-TANK-01` (`interfaceType = LORAWAN`), which is a child of `ESP-MASTER-01` (`AABBCCDDEEFF`).
3. Backend publishes to Master's MQTT topic: `v1/AABBCCDDEEFF/cmd` with:
   ```json
   {
     "type": "SET_STATE",
     "deviceType": "REMOTE",
     "targetNode": "0x01",
     "pin": 1,
     "state": 1,
     "timeout": 1800,
     "logId": 105
   }
   ```
   *(Note: For local valves/motors on the master, the payload uses `"deviceType": "LOCAL"`, `"pin": 1`, and omits `targetNode`).*
4. Master sends LoRa packet to Node `0x01`. Node actuates relay and sends LoRa ACK.
5. Master forwards ACK to `v1/AABBCCDDEEFF/ack`.
6. Backend marks `TriggerLog #105` as `SUCCESS`.

#### Response (`200 OK` - `TriggerLogResponse`):
```json
{
  "logId": 105,
  "componentId": 3,
  "componentName": "Hilltop Tank Inlet Valve",
  "componentType": "VALVE",
  "action": "ON",
  "status": "PENDING",
  "triggeredAt": "2026-09-21T11:50:00",
  "durationMins": 30
}
```

---

### 5.2 Customer Dashboard
Returns all devices and remote tanks accessible to the authenticated customer or sub-user.

- **Method:** `GET`
- **URL:** `/api/app/dashboard`
- **Auth:** `ADMIN` or `USER`

#### Response (`200 OK` - `List<CustomerDashboardResponse>`):
```json
[
  {
    "espId": "ESP-MASTER-01",
    "displayName": "Central Village Pump House",
    "nodeType": "MASTER_GATEWAY",
    "parentEspId": null,
    "isOnline": true,
    "lastHeartbeat": "2026-09-21T11:52:00",
    "batteryPercentage": null,
    "signalRssi": null,
    "motor": {
      "componentId": 1,
      "name": "Main Borewell Motor",
      "status": "ON",
      "mode": "MANUAL",
      "startedAt": "2026-09-21T11:30:00"
    },
    "valves": [
      {
        "componentId": 2,
        "name": "Pump House Manifold Valve",
        "interfaceType": "LOCAL_GPIO",
        "status": "ON",
        "mode": "MANUAL",
        "startedAt": "2026-09-21T11:30:00"
      }
    ],
    "sensors": [
      {
        "componentId": 5,
        "name": "Sump Level Sensor",
        "interfaceType": "LOCAL_GPIO",
        "currentLevel": 92.0,
        "updatedAt": "2026-09-21T11:51:30"
      }
    ]
  },
  {
    "espId": "LORA-TANK-01",
    "displayName": "Hilltop Water Reservoir",
    "nodeType": "LORAWAN_NODE",
    "parentEspId": "ESP-MASTER-01",
    "parentDisplayName": "Central Village Pump House",
    "isOnline": true,
    "lastHeartbeat": "2026-09-21T11:51:00",
    "batteryPercentage": 94.5,
    "signalRssi": -72,
    "valves": [
      {
        "componentId": 3,
        "name": "Hilltop Inlet Valve",
        "interfaceType": "LORAWAN",
        "status": "OFF",
        "mode": "IDLE"
      }
    ],
    "sensors": [
      {
        "componentId": 4,
        "name": "Hilltop Water Level Sensor",
        "interfaceType": "LORAWAN",
        "currentLevel": 78.5,
        "updatedAt": "2026-09-21T11:51:00"
      }
    ]
  }
]
```

---

## 6. Auditing & Notification Behavior

### 6.1 Audit Logs (`AuditLogService`)
- When a LoRa child node is registered:
  - `action`: `DEVICE_ADD_NODE`
  - `target`: `ESP-MASTER-01`
  - `metadata`: `{"childEspId":"LORA-TANK-01","devEui":"70B3D57ED0064F12","shortAddr":"0x01"}`
- When a component is updated:
  - `action`: `COMPONENT_UPDATE`
  - `target`: `LORA-TANK-01`
  - `metadata`: `{"componentId":3,"pin":2}`
- When a valve on a LoRa node is toggled:
  - `action`: `COMPONENT_TOGGLE`
  - `target`: `LORA-TANK-01`
  - `metadata`: `{"componentId":3,"viaMaster":"ESP-MASTER-01","targetNode":"0x01","action":"ON"}`

### 6.2 Push Notifications (`NotificationEventListener`)
- When an event occurs on a remote tank (e.g. `OFFLINE`, `AUTO_CUTOFF`, `BATTERY_LOW`):
  - **`BATTERY_LOW` Handling**: The ESP firmware **does not** publish `BATTERY_LOW` MQTT events. The backend automatically evaluates `batteryPercentage` received in `v1/{mac}/status` and `v1/{mac}/sensor`. When `batteryPercentage < 20.0%`, the server raises the low-battery alert.
- The notification engine checks:
  1. The Owner of the Child Node (automatically set to the Master's Customer Admin).
  2. All Sub-Users granted access to the parent Master Gateway.
- All relevant users receive standard FCM push notifications with title and localized Gujarati/English message.
