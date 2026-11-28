# Smart Village — End-to-End Device Registration Process (JITP)

This document outlines the complete lifecycle of an ESP32 device, from the manufacturing bench to a customer assigning it to sub-users in the mobile/web app.

By utilizing **AWS IoT Just-In-Time Provisioning (JITP)**, we have achieved a zero-touch cloud onboarding process where zero manual infrastructure changes (e.g., Terraform or AWS Console clicks) are required when a new device is manufactured.

---

## The 5 Stages of the ESP Lifecycle

### 1. Manufacturing & Provisioning (Hardware Bench)
This happens physically before the device is shipped.

1. Generate a unique certificate for the device using the Root CA:
   ```bash
   ./scripts/generate-device-cert.sh esp32-device-042
   ```
2. Flash the generated `esp32-device-042.cert.pem` and `esp32-device-042.private.key` onto the ESP32's secure storage (SPIFFS/NVS).
3. Flash the `root-ca.pem` onto the ESP32 (this is the same file for all devices).
4. Flash the firmware.

> **Manufacturer FAQ: Do we need separate firmware code for each ESP?**
> **No.** The firmware code (`.bin` file) is **100% identical** across all devices. The certificates are **NOT** hardcoded into the C++ firmware source code. 
> 
> **How do we add these secret `.pem` and `.key` files?**
> The certificates are flashed into a separate non-volatile storage partition on the ESP32 (such as SPIFFS, LittleFS, or NVS) at the factory line. When the identical firmware boots up, it reads these files from the SPIFFS/NVS filesystem into memory to establish the TLS connection.

*The device is now ready to be shipped. AWS IoT knows nothing about it yet.*

---

### 2. Super Admin Registration (Backend DB)
When a device is ready for sale, the Super Admin adds it to the system.

1. Super Admin calls the API:
   ```http
   POST /api/admin/devices
   {
     "espId": "esp32-device-042",
     "macAddress": "AA:BB:CC:DD:EE:FF",
     "displayName": "Village A Setup",
     "fwVersion": "1.0.0"
   }
   ```
   *Note: If `espId` is omitted, the backend auto-generates one (e.g., `ESP-A1B2C3D4`), but you must use this exact ID when generating the cert in Step 1 if you choose to auto-generate.*

2. **Under the hood**: The Spring Boot backend saves this to the database, and calls the AWS SDK `ensureThingExists()` method. This pre-creates a dormant Thing entry in AWS IoT Core without certificates attached, to ensure backend features (like scheduling) don't break before the device's first boot.

3. Super Admin registers components (valves/motors) for the device:
   ```http
   POST /api/admin/devices/esp32-device-042/components
   { "name": "Main Valve", "type": "VALVE", "gpioPin": 26 }
   ```

---

### 3. First Power-On / Zero-Touch Cloud Onboarding
The device is plugged in for the first time by the installer or customer.

1. The ESP32 connects to WiFi and attempts an MQTT connection to AWS IoT Core using its flashed certificates.
2. AWS IoT Core recognizes the certificate is signed by your registered Root CA.
3. The **JITP Provisioning Template** executes automatically:
   - Activates the certificate.
   - Attaches the certificate to the Thing (named after the cert's `CN`, e.g., `esp32-device-042`).
   - Attaches the `water-device-dynamic-policy` which allows the device to publish/subscribe only to its own `v1/esp32-device-042/*` topics.
4. The device is now fully connected and online.

---

### 4. Assignment to Customer (Super Admin → Customer)
The device is handed over to a specific customer.

1. Super Admin assigns the device:
   ```http
   PUT /api/admin/devices/esp32-device-042/reassign?newOwnerId=<customer-uuid>
   ```
2. **Under the hood**: Spring Boot updates the device's owner in the database. It also calls the AWS SDK `claimDevice()` method to set the `customer_id` attribute on the AWS IoT Thing for cloud-side auditing and future policy scoping.

Now the Customer Admin can see the device in their dashboard.

---

### 5. Access Granting (Customer Admin → Sub-User)
The customer allows local operators (e.g., village workers) to control the device.

1. Customer Admin grants access:
   ```http
   POST /api/customers/<customer-uuid>/devices
   {
     "espUnitIds": ["esp32-device-042"]
   }
   ```
   *(Note: Target user must be created by this Customer Admin first).*

2. The sub-user logs into the app and sees the "Village A Setup" device. They can now manually trigger the valve, triggering the MQTT flow down to the ESP32.

---

## Device Recycling flows

If a device is returned or moved to a completely different customer, the lifecycle supports it:

**Unassign Device**
```http
PUT /api/admin/devices/esp32-device-042/unassign
```
Clears the `owner` in the DB and removes the `customer_id` attribute dynamically from AWS IoT Core. The device is returned to the "Unassigned" pool.

**Deactivate Device**
```http
PATCH /api/admin/devices/esp32-device-042/active?status=false
```
Marks the device inactive in the DB and pushes an `is_active=false` attribute to AWS IoT Core.

**Delete / Deprovision Device**
```http
DELETE /api/admin/devices/esp32-device-042
```
Removes the device and components from the database. AWS IoT Core detaches and deletes all associated certificates and policies, and permanently deletes the Thing profile (enabling seamless JITP re-onboarding if the device is ever re-used).
