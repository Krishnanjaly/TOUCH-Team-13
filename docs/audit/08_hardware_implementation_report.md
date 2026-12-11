# 08 – Hardware and Embedded System Audit

## 1. Firmware Presence & Scope
- **Files:** `TOUCH/firmware/TOUCH_ESP32/TOUCH_ESP32.ino` and `TOUCH/firmware/TOUCH_ESP32/config.h`.
- **Wi-Fi Modes:** Supports both AP mode (`TOUCH-Glove-AP`, `192.168.4.1`, default) and STA mode (falls back to AP if STA connection times out after 15 s).
- **Physical Verification Status:** **Not compiled with Arduino IDE and not tested on physical ESP32 hardware.** All REST interactions were verified only against mocked `fetch` in `tests/esp32.test.mjs`.

## 2. Subsystems Audit

### A. Six Vibration Motors & MOSFET Driver Circuit
- **Software/Firmware:** Six boot-safe, PWM-capable ESP32 GPIO outputs (`MOTOR_1_PIN`..`MOTOR_6_PIN` = `GPIO 13, 14, 27, 26, 25, 18`) initialized `LOW` at boot, controlled via `/braille`, `/motor/test`, and `/motor/stop`, protected by a non-blocking `millis()` timer (`MAX_VIBRATION_MS = 5000 ms`).
- **Limitations:**
  - MOSFET driver hardware (logic-level N-MOSFETs, `220 Ω` gate resistors, `10 kΩ` pulldowns, `1N4148`/`1N5819` flyback diodes) is documented in `HARDWARE_SETUP.md`, not yet verified on a built PCB/breadboard.

### B. Flex Sensors (6 Native ADC1 Channels)
- **Frontend:** `FingerBrailleService.js` implements relaxed/flexed calibration, `0..1` normalization, adjustable threshold, and configurable `sensorMapping` (`-1` for unequipped fingers). `PracticeModeScreen.jsx` and `DeviceSettingsScreen.jsx` consume this service.
- **Firmware (`config.h` & `.ino`):**
  - Reads 6 native 12-bit (`0..4095`) `ADC1` channels (`GPIO 32, 33, 34, 35, 36, 39`) so Wi-Fi stays unaffected without needing an external multiplexer.
  - **Untested physically:** Requires bench calibration with physical flex voltage dividers (`10 kΩ`).

### C. MPU6050 Accelerometer & Gyroscope
- **Firmware:** Uses ESP32 hardware I2C (`Wire.begin(21, 22)`), probes `WHO_AM_I` (`0x68`/`0x72`), reads 14 bytes of accel/gyro data, and explicitly returns `{ available: false, error: "MPU6050 not detected on I2C bus" }` if absent.
- **Limitation:** Raw register reads assume default `±2g` / `±250°/s` ranges and perform no complementary/Kalman tilt fusion; **untested on physical MPU6050**.

### D. IR Proximity Sensor
- **Firmware:** Reads `GPIO 23` digitally when `IR_ENABLED` is `true` and reports `irPersonDetected` in `GET /sensors`.
- **Limitations:** Digital IR modules (`FC-51`) provide binary trigger only (no analog distance in cm), and the frontend does not auto-poll `/sensors` in `CommunicationScreen.jsx` (user initiates recording manually, respecting consent).

### E. Power, Battery Monitoring & Charging Protection
- **Gap:** `BATTERY_MONITOR_PIN` defaults to `-1` (`battery: null` in `/status`). When wired to an ADC pin with a voltage divider, the mapping (`map(rawBat, 1800, 2600, 0, 100)`) must be calibrated to the exact divider ratio used.
- **Hardware Components Absent from Code/Diagrams:** Li-ion battery cell, TP4056 / BMS charging & protection board, and 5V/3.3V regulator lack circuit schematics or BOM verification.
