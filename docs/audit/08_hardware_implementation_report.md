# 08 – Hardware and Embedded System Audit

## 1. Firmware Presence & Scope
- **Files:** `TOUCH/firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino` and `TOUCH/firmware/TOUCH_NodeMCU/config.h`.
- **Wi-Fi Modes:** Supports both AP mode (`TOUCH-Glove-AP`, `192.168.4.1`, default) and STA mode (falls back to AP if STA connection times out after 15 s).
- **Physical Verification Status:** **Not compiled with Arduino IDE and not tested on physical ESP8266 hardware.** All REST interactions were verified only against mocked `fetch` in `tests/nodemcu.test.mjs`.

## 2. Subsystems Audit

### A. Six Vibration Motors & MOSFET Driver Circuit
- **Software/Firmware:** Six independent GPIO outputs (`MOTOR_1_PIN`..`MOTOR_6_PIN` = `GPIO 5, 4, 14, 12, 13, 16`) initialized `LOW` at boot, controlled via `/braille`, `/motor/test`, and `/motor/stop`, protected by a non-blocking `millis()` timer (`MAX_VIBRATION_MS = 5000 ms`) and `ESP.wdtEnable(WDTO_8S)`.
- **Limitations:**
  - `GPIO 16 (D0 / M6)` has **no hardware PWM** on ESP8266 (`writeMotorPin` forces digital `HIGH`/`LOW` on pin 16, whereas M1–M5 scale `analogWrite` duty cycle for `Low`/`Medium`/`High` intensity).
  - MOSFET driver hardware (logic-level N-MOSFETs, `220 Ω` gate resistors, `10 kΩ` pulldowns, `1N4148`/`1N5819` flyback diodes) is documented in `HARDWARE_SETUP.md`, not verified on a built PCB/breadboard.

### B. Flex Sensors & Multiplexing
- **Frontend:** `FingerBrailleService.js` implements relaxed/flexed calibration, `0..1` normalization, adjustable threshold, and configurable `sensorMapping` (`-1` for unequipped fingers). `PracticeModeScreen.jsx` and `DeviceSettingsScreen.jsx` consume this service.
- **Firmware (`config.h` & `.ino`):**
  - Default `USE_FLEX_MUX` is `false` — reads only `A0` (`rawFlex[0]`) and zeros channels `1..5`.
  - **Pin Safety Bug in `config.h`:** When `USE_FLEX_MUX` is set `true`, `MUX_S1_PIN` is defined as `9` (`GPIO 9`) and `MUX_S2_PIN` as `10` (`GPIO 10`). On standard ESP-12E/NodeMCU boards, `GPIO 9` and `GPIO 10` are connected to the internal SPI flash chip (`SD2`/`SD3`), and driving `GPIO 9` often causes crashes or boot failures. A `PCF8574` I2C expander or safer pin assignment is required for 6-channel multiplexing.

### C. MPU6050 Accelerometer & Gyroscope
- **Firmware:** Uses software `Wire.begin(MPU_SDA_PIN, MPU_SCL_PIN)` on `GPIO 0 (D3)` and `GPIO 2 (D4)` (both require pull-ups HIGH at boot, matching I2C 4.7k–10k pull-up resistors), probes `WHO_AM_I` (`0x68`/`0x72`), reads 14 bytes of accel/gyro data, and explicitly returns `{ available: false, error: "MPU6050 not detected on I2C bus" }` if absent.
- **Limitation:** Raw register reads assume default `±2g` / `±250°/s` ranges and perform no complementary/Kalman tilt fusion or gesture recognition; **untested on physical MPU6050**.

### D. IR Proximity Sensor
- **Firmware:** Reads `GPIO 3 (RX)` digitally when `IR_ENABLED` is `true` and reports `irPersonDetected` in `GET /sensors`.
- **Limitations:** Using `GPIO 3 (RX)` conflicts with USB-Serial RX debugging while enabled; digital IR modules (`FC-51`) provide binary trigger only (no distance in cm); and the frontend does not auto-poll `/sensors` in `CommunicationScreen.jsx` (user initiates recording manually, which respects consent).

### E. Power, Battery Monitoring & Charging Protection
- **Gap:** `BATTERY_MONITOR_PIN` is `-1` (`battery: null` in `/status`). If set `>= 0` in `.ino`, line 222 currently returns a hardcoded `doc["battery"] = 100` placeholder instead of reading an ADC voltage divider!
- **Hardware Components Absent from Code/Diagrams:** Li-ion battery cell, TP4056 / BMS charging & protection board, and 5V/3.3V regulator lack circuit schematics or BOM verification.
