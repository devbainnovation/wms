# Smart Village Water Management - API Reference
# Base URL: http://localhost:8080
# All authenticated endpoints require: Authorization: Bearer <JWT_TOKEN>

================================================================================
## 1. AUTH CONTROLLER (/api/auth) — No Authentication Required
================================================================================

### 1.1 Send OTP
# Description: Send OTP to a user's phone number for authentication
# Method: POST
# Auth: None

curl -X POST "http://localhost:8080/api/auth/send-otp" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "9876543210"
  }'

# Response: "OTP sent successfully"

---

### 1.2 Verify OTP
# Description: Verify OTP and get JWT token. Mock OTP is always "123456"
# Method: POST
# Auth: None

curl -X POST "http://localhost:8080/api/auth/verify-otp" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "9876543210",
    "otp": "123456",
    "deviceInfo": "Android 14 / Pixel 8"
  }'

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiJ9...",
#   "userId": "550e8400-e29b-41d4-a716-446655440000",
#   "role": "ADMIN",
#   "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
# }

---

### 1.3 Login with Username/Password
# Description: Authenticate using username and password, returns JWT token
# Method: POST
# Auth: None

curl -X POST "http://localhost:8080/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin1",
    "password": "password123",
    "deviceInfo": "Chrome / Windows 11"
  }'

# Response: Same as Verify OTP response

---

### 1.4 Logout
# Description: Invalidate a user session
# Method: POST
# Auth: None (session ID in path)

curl -X POST "http://localhost:8080/api/auth/logout/a1b2c3d4-e5f6-7890-abcd-ef1234567890"

# Response: "Logged out successfully"


================================================================================
## 2. SUPER ADMIN CONTROLLER (/api/admin) — Role: SUPER_ADMIN only
================================================================================

### 2.1 Register Device (Inventory)
# Description: Register a new ESP device into inventory (no owner initially)
# Method: POST

curl -X POST "http://localhost:8080/api/admin/devices" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "espId": "ESP-WATER01",
    "macAddress": "AABBCCDDEEFF",
    "displayName": "Farm Pump Controller",
    "fwVersion": "1.0.0",
    "simCardNumber": "9876543210",
    "networkProvider": "Airtel",
    "planExpiry": "2026-12-31"
  }'

# Note: If espId is null or empty, it will be auto-generated as "ESP-XXXXXXXX"
# Note: macAddress should be 12 alphanumeric characters without colons.
# Response: DeviceResponse object with saved details

---

### 2.2 Get All Devices (Paginated)
# Description: Get all devices in the system with pagination
# Method: GET

curl -X GET "http://localhost:8080/api/admin/devices?page=0&size=10" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: Paginated list of DeviceResponse objects

---

### 2.3 Get Devices by Customer
# Description: Get all devices owned by a specific customer admin
# Method: GET

curl -X GET "http://localhost:8080/api/admin/customers/550e8400-e29b-41d4-a716-446655440000/devices?page=0&size=10" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: Paginated list of DeviceResponse objects owned by that customer

---

### 2.4 Get Unassigned Devices
# Description: Get all devices that have no owner (available for assignment)
# Method: GET

curl -X GET "http://localhost:8080/api/admin/devices/unassigned" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: List of DeviceResponse objects with no owner

---

### 2.5 Update Device
# Description: Update device display name and firmware version
# Method: PUT

curl -X PUT "http://localhost:8080/api/admin/devices/ESP-WATER01" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "displayName": "Updated Pump Controller",
    "fwVersion": "1.1.0",
    "simCardNumber": "9876543210",
    "networkProvider": "Jio",
    "planExpiry": "2027-01-15"
  }'

# Response: Updated DeviceResponse object

---

### 2.6 Delete Device
# Description: Delete a device and all its access grants
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/admin/devices/ESP-WATER01" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "Device deleted"

---

### 2.6.1 Register / Pair Child LoRa Node under Master Gateway
# Description: Dynamically pair a new remote LoRa child node under an owned Master Gateway
# Method: POST
# Roles: SUPER_ADMIN, ADMIN (must own master device)

curl -X POST "http://localhost:8080/api/admin/devices/ESP-MASTER01/nodes" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_OR_SUPER_ADMIN_TOKEN>" \
  -d '{
    "displayName": "Hilltop Tank 1",
    "loraDevEui": "70B3D57ED0064F12",
    "loraShortAddress": "0x01",
    "loraFrequencyMhz": 865.00
  }'

# Response: DeviceResponse object with nodeType="LORAWAN_NODE" and parentEspId="ESP-MASTER01"

---

### 2.6.2 List Child Nodes under Master Gateway
# Description: Get all child LoRa nodes and their radio health (RSSI, SNR) paired under a master
# Method: GET
# Roles: SUPER_ADMIN, ADMIN (must own master), USER (with access to master)

curl -X GET "http://localhost:8080/api/admin/devices/ESP-MASTER01/nodes" \
  -H "Authorization: Bearer <TOKEN>"

# Response: List of DeviceResponse objects

---

### 2.6.3 Update Child LoRa Node
# Description: Update a paired child node's display name or LoRa radio parameters
# Method: PUT
# Roles: SUPER_ADMIN, ADMIN (must own master device)

curl -X PUT "http://localhost:8080/api/admin/devices/ESP-MASTER01/nodes/LORA-NODE01" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_OR_SUPER_ADMIN_TOKEN>" \
  -d '{
    "displayName": "Updated Tank Node Name",
    "loraDevEui": "70B3D57ED0064F12",
    "loraShortAddress": "0x01",
    "loraFrequencyMhz": 865.00
  }'

# Response: Updated DeviceResponse object

---

### 2.6.4 Delete Child LoRa Node
# Description: Delete a child node and its components/schedules
# Method: DELETE
# Roles: SUPER_ADMIN, ADMIN (must own master device)

curl -X DELETE "http://localhost:8080/api/admin/devices/ESP-MASTER01/nodes/LORA-NODE01" \
  -H "Authorization: Bearer <ADMIN_OR_SUPER_ADMIN_TOKEN>"

# Response: "Child node deleted successfully"

---

### 2.7 Add Component to Device
# Description: Add a component (valve, sensor, motor) to a device
# Method: POST
# Component types: VALVE, SENSOR, MOTOR

curl -X POST "http://localhost:8080/api/admin/devices/ESP-WATER01/components" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "type": "VALVE",
    "gpioPin": 26,
    "name": "Main Water Valve",
    "isActive": true
  }'

# Response: Saved ComponentResponse object with generated componentId

---

### 2.8 Update Component
# Description: Update a component's details
# Method: PUT

curl -X PUT "http://localhost:8080/api/admin/devices/ESP-WATER01/components/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "type": "VALVE",
    "gpioPin": 27,
    "name": "Updated Valve Name",
    "isActive": true
  }'

# Response: Updated ComponentResponse object

---

### 2.9 Delete Component
# Description: Delete a component from a device
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/admin/devices/ESP-WATER01/components/1" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "Component deleted"

---

### 2.10 Create Customer Admin
# Description: Create a new customer admin (ADMIN role) and optionally assign devices
# Method: POST

curl -X POST "http://localhost:8080/api/admin/customers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "phoneNumber": "9876543210",
    "username": "customeradmin1",
    "password": "securepass123",
    "fullName": "Rajesh Kumar",
    "email": "rajesh@example.com",
    "espUnitIds": ["ESP-WATER01", "ESP-WATER02"]
  }'

# Note: espUnitIds is optional. If provided, devices are assigned (ownership) to this admin.
# Response: Created UserResponse object (excludes password)

---

### 2.11 Assign Devices to Customer
# Description: Assign device ownership to a customer admin (devices move to admin's inventory)
# Method: POST

curl -X POST "http://localhost:8080/api/admin/customers/550e8400-e29b-41d4-a716-446655440000/devices" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "customerId": "550e8400-e29b-41d4-a716-446655440000",
    "espUnitIds": ["ESP-WATER03", "ESP-WATER04"]
  }'

# Response: "Devices assigned successfully"

---

### 2.12 Get All Customers
# Description: Get all users with ADMIN role
# Method: GET

curl -X GET "http://localhost:8080/api/admin/customers" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: List of UserResponse objects with ADMIN role

---

### 2.13 Delete Customer
# Description: Delete a customer admin, unassigning their devices and deleting their sub-users
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/admin/customers/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "Customer deleted successfully"

---

### 2.13 Create Schedule (Super Admin)
# Description: Create a schedule for a component
# Method: POST

curl -X POST "http://localhost:8080/api/admin/schedules?componentId=1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "days": [1, 2, 3, 4, 5],
    "startTime": "06:30:00",
    "endTime": "07:00:00",
    "durationMins": 30,
    "isEnabled": true
  }'

# days: 1=Monday, 2=Tuesday, ..., 7=Sunday
# startTime/endTime: HH:mm:ss format (LocalTime)
# Response: Created ScheduleResponse object (includes endTime)

---

### 2.14 Update Schedule (Super Admin)
# Description: Update an existing schedule
# Method: PUT

curl -X PUT "http://localhost:8080/api/admin/schedules/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>" \
  -d '{
    "days": [6, 7],
    "startTime": "19:00:00",
    "endTime": "19:45:00",
    "durationMins": 45,
    "isEnabled": true
  }'

# Response: Updated ScheduleResponse object

---

### 2.15 Delete Schedule (Super Admin)
# Description: Delete a schedule
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/admin/schedules/1" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "Schedule deleted"

---

### 2.16 Create Manual Trigger (Super Admin)
# Description: Create a manual trigger for a component (no schedule conflict check)
# Method: POST

curl -X POST "http://localhost:8080/api/admin/manual-triggers?componentId=1&action=ON" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# action: "ON" or "OFF"
# Response: Created ManualTriggerResponse object

---

### 2.17 Delete Manual Trigger (Super Admin)
# Description: Delete a manual trigger
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/admin/manual-triggers/1" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "Manual trigger deleted"

---

### 2.18 System Dashboard
# Description: Get system-wide stats (total devices, admins, etc.)
# Method: GET

curl -X GET "http://localhost:8080/api/admin/system/dashboard" \
  -H "Authorization: Bearer <SUPER_ADMIN_TOKEN>"

# Response: "System Dashboard Data (Total Admins: X, Devices: Y)"


================================================================================
## 3. ADMIN (CUSTOMER) CONTROLLER (/api/customer) — Role: ADMIN or SUPER_ADMIN
================================================================================

### 3.1 Create Sub-User
# Description: Create a sub-admin or user under this admin, with permissions and device access
# Method: POST
# Max 5 users per admin
# Roles allowed: USER

curl -X POST "http://localhost:8080/api/customer/users" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{
    "phoneNumber": "9123456789",
    "username": "subuser1",
    "password": "userpass123",
    "fullName": "Suresh Operator",
    "email": "suresh@example.com",
    "role": "USER",
    "permissions": {
      "canViewDashboard": true,
      "canControlValves": true,
      "canCreateSchedules": true,
      "canUpdateSchedules": false,
      "canDeleteSchedules": false,
      "canCreateTriggers": true,
      "canManageNotifs": true
    },
    "espUnitIds": ["ESP-WATER01", "ESP-WATER02"]
  }'

# Note: 
#   - permissions object controls what the user can do
#   - espUnitIds grants ACCESS to these devices (admin stays as owner)
#   - role must be USER
# Response: Created UserResponse object with permissions (excludes password)

---

### 3.2 Get Users (Sub-users)
# Description: Get all sub-users created by this admin
# Method: GET

curl -X GET "http://localhost:8080/api/customer/users" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# Response: List of UserResponse objects belonging to this admin

---

### 3.3 Grant Device Access to User
# Description: Grant a sub-user access to specific devices (admin stays as owner)
# Method: POST

curl -X POST "http://localhost:8080/api/customer/users/660e8400-e29b-41d4-a716-446655440000/devices" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{
    "customerId": "660e8400-e29b-41d4-a716-446655440000",
    "espUnitIds": ["ESP-WATER01", "ESP-WATER03"]
  }'

# Note: Admin must own the devices. User must belong to this admin.
# Response: "Device access granted to user: subuser1"

---

### 3.4 Delete User
# Description: Delete a sub-user (prototype - currently returns mock response)
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/customer/users/660e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# Response: "User deleted"

---

### 3.5 Update User Permissions
# Description: Update a sub-user's feature permissions
# Method: PUT

curl -X PUT "http://localhost:8080/api/customer/users/660e8400-e29b-41d4-a716-446655440000/permissions" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{
    "canViewDashboard": true,
    "canControlValves": false,
    "canCreateSchedules": true,
    "canUpdateSchedules": true,
    "canDeleteSchedules": false,
    "canCreateTriggers": true,
    "canManageNotifs": true
  }'

# Response: "Permissions updated successfully"

---

### 3.6 Get Devices (Admin's devices)
# Description: Get all devices owned by this admin
# Method: GET

curl -X GET "http://localhost:8080/api/customer/devices" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# Response: List of DeviceResponse objects owned by this admin

---

### 3.7 Create Schedule (Admin)
# Description: Create a schedule for a component (normally should check ownership)
# Method: POST

curl -X POST "http://localhost:8080/api/customer/schedules?componentId=1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{
    "days": [1, 2, 3, 4, 5],
    "startTime": "06:30:00",
    "endTime": "07:00:00",
    "durationMins": 30,
    "isEnabled": true
  }'

# days: 1=Monday ... 7=Sunday
# Response: Created ScheduleResponse object

---

### 3.8 Update Schedule (Admin)
# Description: Update an existing schedule
# Method: PUT

curl -X PUT "http://localhost:8080/api/customer/schedules/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{
    "days": [1, 3, 5],
    "startTime": "07:00:00",
    "endTime": "07:20:00",
    "durationMins": 20,
    "isEnabled": true
  }'

# Response: Updated ScheduleResponse object

---

### 3.9 Delete Schedule (Admin)
# Description: Delete a schedule
# Method: DELETE

curl -X DELETE "http://localhost:8080/api/customer/schedules/1" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# Response: "Schedule deleted"

---

### 3.10 Create Manual Trigger (Admin - with schedule conflict check)
# Description: Create a manual trigger with schedule conflict validation
# Method: POST
# Note: Cannot trigger ON if a schedule is currently active for VALVE components

curl -X POST "http://localhost:8080/api/customer/manual-triggers?componentId=1&action=ON" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# action: "ON" or "OFF"
# Note: If a schedule is currently active for a VALVE:
#   - "ON" action → will be REJECTED with error
#   - "OFF" action → will be ALLOWED (can turn off during active schedule)
# Response: Created ManualTriggerResponse object

---

### 3.11 Configure Motor Settings
# Description: Get or update motor automation rules (link motor to sensor with min/max thresholds)
# Method: GET / PUT

# GET
curl -X GET "http://localhost:8080/api/customer/devices/motor-settings?motorId=1" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# PUT
curl -X PUT "http://localhost:8080/api/customer/devices/motor-settings?motorId=1&sensorId=2&min=20.0&max=80.0" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# motorId: component ID of the motor
# sensorId: component ID of the sensor
# min/max: threshold levels for auto on/off
# Response (GET): MotorSettingsResponse object (includes mode: "LEVEL" | "VALVE_INTERLOCK", linkedValveIds, onDelaySecs, offLeadSecs)
# Response (PUT): "Motor settings updated"

---

### 3.11B Configure Motor Valve Interlock Sequencing
# Description: Configure hydraulic safety interlock rules for pump-valve sequencing (ADMIN or SUPER_ADMIN only)
# Method: PUT
# Auth: ADMIN or SUPER_ADMIN

curl -X PUT "http://localhost:8080/api/customer/devices/motor-settings/interlock" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "motorId": 1,
    "valveIds": [2, 3],
    "onDelaySecs": 5,
    "offLeadSecs": 5
  }'

# motorId: component ID of the motor (type MOTOR)
# valveIds: 1..16 component IDs of linked valves in the same cluster
# onDelaySecs: delay before motor start (0..600, default 5)
# offLeadSecs: lead time before valves close (0..15, default 5)
# Response: "Motor interlock settings updated"

---

### 3.12 Push Sensor Reading (Test Endpoint)
# Description: Mock endpoint for sensors to push data (normally via MQTT)
# Method: POST
# Auth: Open (permitAll) - for testing only

curl -X POST "http://localhost:8080/api/customer/devices/readings?sensorId=2&level=75.5"

# sensorId: component ID of the sensor
# level: current tank/sensor level reading
# Response: "Reading processed"

---

### 3.13 Get Subscriptions
# Description: Get list of device subscriptions with expiry (prototype/placeholder)
# Method: GET

curl -X GET "http://localhost:8080/api/customer/subscriptions" \
  -H "Authorization: Bearer <ADMIN_TOKEN>"

# Response: "Subscriptions list"


================================================================================
## 4. APP CONTROLLER (/api/app) — Role: USER or ADMIN
================================================================================

### 4.1 Get Dashboard (User's Devices)
# Description: Get all devices accessible to the current user
# Method: GET
# For ADMIN: returns devices they own
# For USER: returns devices they have been granted access to

curl -X GET "http://localhost:8080/api/app/dashboard" \
  -H "Authorization: Bearer <USER_TOKEN>"

# Response: List of DeviceResponse objects (with nested ComponentResponse list)

---

### 4.2 Toggle Component (Control Valve)
# Description: Send ON/OFF command to a component
# Method: POST
# Permission Required: canControlValves + device access
# For USER: checks UserDeviceAccess AND UserPermission.canControlValves
# For ADMIN: bypasses all permission checks

curl -X POST "http://localhost:8080/api/app/control/toggle?componentId=1&action=ON&duration=30" \
  -H "Authorization: Bearer <USER_TOKEN>"

# componentId: ID of the component to control
# action: "ON" or "OFF"
# duration: duration in minutes. 
#           - MANDATORY for VALVE ON.
#           - OPTIONAL for MOTOR ON (defaults to 60 mins).
#           - For MOTORs with automation: shuts off when EITHER duration expires OR tank level hits max.
# Response (success): TriggerLogResponse object with logId
# Response (no access): 403 "Access denied: You do not have access to this component's device"
# Response (no permission): 403 "Permission denied: You do not have permission to control valves"

---

### 4.3 Get Schedules
# Description: Get schedules for devices accessible to the current user
# Method: GET
# For ADMIN: returns schedules on devices they own
# For USER: returns schedules on devices they have access to

curl -X GET "http://localhost:8080/api/app/schedules" \
  -H "Authorization: Bearer <USER_TOKEN>"

# Response: List of ScheduleResponse objects


================================================================================
## 5. USER CONTROLLER (/api/user) — Role: USER only
================================================================================

### 5.1 Create Manual Trigger (User - with permission & schedule check)
# Description: Create a manual trigger (checks canCreateTriggers + device access)
# Method: POST

curl -X POST "http://localhost:8080/api/user/manual-triggers?componentId=1&action=OFF" \
  -H "Authorization: Bearer <USER_TOKEN>"

# action: "ON" or "OFF"
# Permission check: requires canCreateTriggers = true
# Schedule check: Cannot trigger ON during active schedule (for VALVE components)
# Response (success): Created ManualTriggerResponse object
# Response (no access): 403 "Access denied: You do not have access to this component's device"
# Response (no permission): 403 "Permission denied: You do not have permission to create triggers"


================================================================================
## PERMISSION MODEL SUMMARY
================================================================================

# ROLE HIERARCHY:
#   SUPER_ADMIN > ADMIN > USER
#
# DEVICE OWNERSHIP vs ACCESS:
#   - SUPER_ADMIN assigns OWNERSHIP to ADMIN (EspUnit.owner = Admin)
#   - ADMIN grants ACCESS to USER (UserDeviceAccess table)
#   - Admin always remains device owner, even after granting access
#   - Master-Node Hierarchy: ADMIN can pair/manage child LoRa nodes under Master Gateways they own.
#   - Sub-users granted access to a Master Gateway automatically inherit view and control access to all child nodes under that gateway.
#
# FEATURE PERMISSIONS (UserPermission - for USER only):
#   - canViewDashboard:   Can view device dashboard (default: true)
#   - canControlValves:   Can toggle components ON/OFF
#   - canCreateSchedules: Can create new schedules
#   - canUpdateSchedules: Can modify existing schedules
#   - canDeleteSchedules: Can delete schedules
#   - canCreateTriggers:  Can create manual triggers
#   - canManageNotifs:    Can manage notifications
#   - ADMIN bypasses all permission checks
#
# CONTROLLER ACCESS:
#   /api/auth/*        → No auth required
#   /api/admin/*       → SUPER_ADMIN only
#   /api/customer/*    → ADMIN or SUPER_ADMIN
#   /api/app/*         → USER or ADMIN
#   /api/user/*        → USER only
