# TOUCH Hardware Setup & ESP32 Firmware Guide

## 1. Component List
- **Microcontroller**: ESP32 DevKit V1 (ESP-WROOM-32)
- **Tactile Actuators**: 6× Micro Coin / Cylindrical Vibration Motors (3V–5V DC)
- **Motor Driver Stage** (per motor):
  - 6× Logic-level N-channel MOSFETs (e.g., `IRLZ44N`, `AO3400`, or `2N7002` for low-current coin motors < 100 mA)
  - 6× `220 Ω` gate current-limiting resistors
  - 6× `10 kΩ` gate-to-GND pulldown resistors (ensures motors stay OFF during ESP32 boot/reset)
  - 6× Flyback diodes (`1N4148` or `1N5819`) in reverse-parallel across each motor
- **Sensors**:
  - 1× to 6× Flex Sensors (with `10 kΩ` voltage-divider resistors wired directly to ESP32 ADC1 channels `GPIO 32, 33, 34, 35, 36, 39`)
  - 1× `MPU6050` 6-axis Accelerometer + Gyroscope module (I2C)
  - 1× IR Proximity Sensor module (e.g., `FC-51` / `TCRT5000`)
- **Power**: Dedicated 5V / 3.7V LiPo + TP4056 charging/protection + 5V/3.3V regulator for motors and ESP32, sharing a **common GND**.

> **CRITICAL SAFETY RULE**: Never connect vibration motors directly to ESP32 GPIO pins. ESP32 GPIOs are 3.3V logic pins (~12 mA safe continuous limit); direct motor loads or inductive kickback can permanently damage the chip.

---

## 2. ESP32 Pin Connection Table (`firmware/TOUCH_ESP32/config.h`)

| Function | Braille Dot / Finger | ESP32 GPIO | Notes |
|---|---|---|---|
| Motor M1 Driver Gate | Dot 1 (Left Index) | `GPIO 13` | Boot-safe, PWM capable |
| Motor M2 Driver Gate | Dot 2 (Left Middle) | `GPIO 14` | Boot-safe, PWM capable |
| Motor M3 Driver Gate | Dot 3 (Left Ring) | `GPIO 27` | Boot-safe, PWM capable |
| Motor M4 Driver Gate | Dot 4 (Right Index) | `GPIO 26` | Boot-safe, PWM capable |
| Motor M5 Driver Gate | Dot 5 (Right Middle) | `GPIO 25` | Boot-safe, PWM capable |
| Motor M6 Driver Gate | Dot 6 (Right Ring) | `GPIO 18` | Boot-safe, PWM capable |
| MPU6050 `SDA` | Orientation / IMU | `GPIO 21` | Default ESP32 hardware I2C SDA |
| MPU6050 `SCL` | Orientation / IMU | `GPIO 22` | Default ESP32 hardware I2C SCL |
| IR Proximity `OUT` | Presence Detection | `GPIO 23` | Active LOW on standard FC-51 / TCRT5000 |
| Flex Channel 0 | Dot 1 / Finger 1 | `GPIO 32` | ADC1_CH4 (12-bit, Wi-Fi safe) |
| Flex Channel 1 | Dot 2 / Finger 2 | `GPIO 33` | ADC1_CH5 (12-bit, Wi-Fi safe) |
| Flex Channel 2 | Dot 3 / Finger 3 | `GPIO 34` | ADC1_CH6 (input-only, external 10k divider) |
| Flex Channel 3 | Dot 4 / Finger 4 | `GPIO 35` | ADC1_CH7 (input-only, external 10k divider) |
| Flex Channel 4 | Dot 5 / Finger 5 | `GPIO 36` (`VP`) | ADC1_CH0 (input-only, external 10k divider) |
| Flex Channel 5 | Dot 6 / Finger 6 | `GPIO 39` (`VN`) | ADC1_CH3 (input-only, external 10k divider) |

---

## 3. MOSFET Motor Driver Wiring (Per Channel)
```text
ESP32 GPIO (e.g. GPIO 13) ──[ 220 Ω ]──┬──► MOSFET Gate (G)
                                       │
                                    [10 kΩ]
                                       │
                                      GND

+3.7V / +5V Motor Supply ──┬──► Motor (+)
                           │
                        [1N5819 Cathode]
                           │
Motor (–) ─────────────────┴──► MOSFET Drain (D)
                                MOSFET Source (S) ──► Common GND (shared with ESP32 GND)
```

---

## 4. Flex Sensor Wiring
- Wire each Flex Sensor as a `3.3V → Flex Sensor → ADC1 Pin → 10 kΩ Resistor → GND` voltage divider.
- Because ESP32 exposes 6 native `ADC1` channels (`GPIO 32, 33, 34, 35, 36, 39`), no external multiplexer is required and Wi-Fi remains unaffected (unlike `ADC2`).
- If fewer than 6 physical flex sensors are installed, set unused channels to `Not Equipped` (`-1`) in **Device Settings** inside the web app.

---

## 5. Arduino IDE Firmware Upload Instructions
1. Open Arduino IDE and install the **esp32** board package by Espressif Systems via **Boards Manager**.
2. Install **ArduinoJson** (v6.x or v7.x) via **Library Manager**.
3. Open `TOUCH/firmware/TOUCH_ESP32/TOUCH_ESP32.ino`.
4. Review `TOUCH/firmware/TOUCH_ESP32/config.h` for Wi-Fi mode (`WIFI_AP_MODE` `true` creates `TOUCH-Glove-AP` at `192.168.4.1`; `false` joins your router in STA mode).
5. Select **Board: ESP32 Dev Module**, **Upload Speed: 115200** (or `921600`), and your COM port.
6. Click **Upload**, and open Serial Monitor at **115200 baud** to confirm boot logs and IP address.
