# TOUCH Hardware Setup & ESP8266 Firmware Guide

## 1. Component List
- **Microcontroller**: NodeMCU ESP8266 (ESP-12E, Amica / LoLin)
- **Tactile Actuators**: 6× Micro Coin / Cylindrical Vibration Motors (3V–5V DC)
- **Motor Driver Stage** (per motor):
  - 6× Logic-level N-channel MOSFETs (e.g., `IRLZ44N`, `AO3400`, or `2N7002` for low-current coin motors < 100 mA)
  - 6× `220 Ω` gate current-limiting resistors
  - 6× `10 kΩ` gate-to-GND pulldown resistors (ensures motors stay OFF during ESP8266 boot/reset)
  - 6× Flyback diodes (`1N4148` or `1N5819`) in reverse-parallel across each motor
- **Sensors**:
  - 1× to 6× Flex Sensors (with `10 kΩ` voltage-divider resistors; use an 8-channel `CD74HC4051` / `74HC4067` analog multiplexer if wiring >1 flex sensor to ESP8266 `A0`)
  - 1× `MPU6050` 6-axis Accelerometer + Gyroscope module (I2C)
  - 1× IR Proximity Sensor module (e.g., `FC-51` / `TCRT5000`)
- **Power**: Dedicated 5V / 3.7V LiPo + 5V boost regulator for motors + USB or 5V regulated supply to NodeMCU `VIN`, sharing a **common GND**.

> **CRITICAL SAFETY RULE**: Never connect vibration motors directly to NodeMCU GPIO pins. ESP8266 GPIOs are rated for 3.3V and ~12 mA max; direct motor loads or inductive kickback can permanently damage the chip.

---

## 2. NodeMCU ESP8266 Pin Connection Table (`firmware/TOUCH_NodeMCU/config.h`)

| Function | Braille Dot / Finger | NodeMCU Label | ESP8266 GPIO | Notes |
|---|---|---|---|---|
| Motor M1 Driver Gate | Dot 1 (Left Index) | `D1` | `GPIO 5` | Boot-safe, PWM capable |
| Motor M2 Driver Gate | Dot 2 (Left Middle) | `D2` | `GPIO 4` | Boot-safe, PWM capable |
| Motor M3 Driver Gate | Dot 3 (Left Ring) | `D5` | `GPIO 14` | Boot-safe, PWM capable |
| Motor M4 Driver Gate | Dot 4 (Right Index) | `D6` | `GPIO 12` | Boot-safe, PWM capable |
| Motor M5 Driver Gate | Dot 5 (Right Middle) | `D7` | `GPIO 13` | Boot-safe, PWM capable |
| Motor M6 Driver Gate | Dot 6 (Right Ring) | `D0` | `GPIO 16` | Boot-safe digital ON/OFF (no hardware PWM on GPIO16) |
| MPU6050 `SDA` | Orientation / IMU | `D3` | `GPIO 0` | Requires pull-up HIGH at boot (matches I2C 4.7k–10k pull-up) |
| MPU6050 `SCL` | Orientation / IMU | `D4` | `GPIO 2` | Requires pull-up HIGH at boot (matches I2C 4.7k–10k pull-up) |
| IR Proximity `OUT` | Presence Detection | `RX` | `GPIO 3` | Set `IR_ENABLED false` in `config.h` if using Serial RX |
| Flex Sensor Input | Finger Flex Feedback | `A0` | `ADC0` | Voltage divider `0–3.3V` (or `CD74HC4051` mux output if `USE_FLEX_MUX true`) |

---

## 3. MOSFET Motor Driver Wiring (Per Channel)
```text
NodeMCU GPIO (e.g. D1) ──[ 220 Ω ]──┬──► MOSFET Gate (G)
                                     │
                                  [10 kΩ]
                                     │
                                    GND

+3.7V / +5V Motor Supply ──┬──► Motor (+)
                           │
                        [1N5819 Cathode]
                           │
Motor (–) ─────────────────┴──► MOSFET Drain (D)
                                MOSFET Source (S) ──► Common GND (shared with NodeMCU GND)
```

---

## 4. Flex Sensor Wiring
- **Single Flex Sensor (Default `USE_FLEX_MUX false`)**: Connect `3.3V` → Flex Sensor → `A0` → `10 kΩ` resistor → `GND`. In the web app **Device Settings**, set unused fingers to `Not Equipped` (`-1`) so accuracy evaluates only equipped channels.
- **Six Flex Sensors (`USE_FLEX_MUX true`)**: Connect each flex divider to `Y0–Y5` of a `CD74HC4051` multiplexer, `COM` to `A0`, and select pins `S0–S2` as configured in `config.h`.

---

## 5. Arduino IDE Firmware Upload Instructions
1. Open Arduino IDE and install the **ESP8266** board package via **Boards Manager** (`http://arduino.esp8266.com/stable/package_esp8266com_index.json`).
2. Install **ArduinoJson** (v6.x or v7.x) via **Library Manager**.
3. Open `TOUCH/firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`.
4. Review `TOUCH/firmware/TOUCH_NodeMCU/config.h` for Wi-Fi mode (`WIFI_AP_MODE` `true` creates `TOUCH-Glove-AP` at `192.168.4.1`; `false` joins your router in STA mode).
5. Select **Board: NodeMCU 1.0 (ESP-12E Module)**, **Upload Speed: 115200**, and your COM port.
6. Disconnect any loads on `GPIO 0 (D3)` if flashing fails, click **Upload**, and open Serial Monitor at **115200 baud** to confirm boot logs and IP address.

