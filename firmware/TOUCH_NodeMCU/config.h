/**
 * config.h
 * Hardware, Wi-Fi, and Safety Configuration for TOUCH NodeMCU ESP8266 Firmware.
 *
 * IMPORTANT HARDWARE SAFETY:
 *  - NEVER connect vibration motors directly to ESP8266 GPIO pins (max 12 mA/pin).
 *  - Always drive motors via logic-level N-channel MOSFETs (e.g. IRLZ44N / 2N7002 / AO3400)
 *    with 220 Ohm gate resistors, 10k Ohm gate pulldown resistors, and 1N4148/1N5819
 *    flyback diodes across each motor coil.
 *  - Power motors from an external 3.7V-5V supply sharing common GND with the NodeMCU.
 */

#ifndef TOUCH_CONFIG_H
#define TOUCH_CONFIG_H

// ============================================================================
// 1. WI-FI MODE CONFIGURATION
// ============================================================================
// Set WIFI_AP_MODE to true to create a standalone hotspot ("TOUCH-Glove-AP" at 192.168.4.1).
// Set WIFI_AP_MODE to false to connect to an existing router/hotspot in Station (STA) mode.
#define WIFI_AP_MODE          true

#define AP_SSID               "TOUCH-Glove-AP"
#define AP_PASSWORD           "touchbraille123"   // Minimum 8 characters

#define STA_SSID              "YOUR_WIFI_SSID"
#define STA_PASSWORD          "YOUR_WIFI_PASSWORD"

#define HTTP_SERVER_PORT      80

// ============================================================================
// 2. SAFE GPIO PIN ASSIGNMENTS (NodeMCU ESP8266)
// ============================================================================
// Six boot-safe GPIOs for the 6 MOSFET motor driver channels (M1..M6 -> Dots 1..6):
//   M1 (Dot 1 - Left Index)   : D1 (GPIO 5)
//   M2 (Dot 2 - Left Middle)  : D2 (GPIO 4)
//   M3 (Dot 3 - Left Ring)    : D5 (GPIO 14)
//   M4 (Dot 4 - Right Index)  : D6 (GPIO 12)
//   M5 (Dot 5 - Right Middle) : D7 (GPIO 13)
//   M6 (Dot 6 - Right Ring)   : D0 (GPIO 16) - Digital ON/OFF (GPIO16 has no hardware PWM)
#define MOTOR_1_PIN           5    // D1
#define MOTOR_2_PIN           4    // D2
#define MOTOR_3_PIN           14   // D5
#define MOTOR_4_PIN           12   // D6
#define MOTOR_5_PIN           13   // D7
#define MOTOR_6_PIN           16   // D0

// Software I2C for MPU6050 Accelerometer + Gyroscope
// D3 (GPIO 0) and D4 (GPIO 2) require HIGH at boot, which naturally matches
// I2C pull-up resistors (4.7k - 10k Ohm to 3.3V).
#define MPU_SDA_PIN           0    // D3
#define MPU_SCL_PIN           2    // D4
#define MPU6050_ADDR          0x68

// IR Proximity Sensor Digital Input (Active LOW on common FC-51 / TCRT5000 modules)
// Note: GPIO 3 (RX) is used here so GPIO 15 (D8) boot-pulldown constraints are avoided.
// Set IR_ENABLED to false if using Serial RX input during bench debugging.
#define IR_ENABLED            true
#define IR_SENSOR_PIN         3    // RX (GPIO 3)
#define IR_ACTIVE_LOW         true

// Flex Sensor Configuration
// ESP8266 has 1 native ADC pin (A0).
// - Direct single-channel mode (USE_FLEX_MUX = false): A0 reads channel 0 (other channels report 0).
// - 8-channel CD74HC4051 / 74HC4067 Multiplexer mode (USE_FLEX_MUX = true): reads all 6 flex sensors via A0.
#define FLEX_ADC_PIN          A0
#define USE_FLEX_MUX          false
// Optional multiplexer address pins (if USE_FLEX_MUX is true, assign free GPIOs / I2C expander)
#define MUX_S0_PIN            15   // D8 (must remain LOW at boot; fine as mux output after boot)
#define MUX_S1_PIN            9    // Adjust for your board if mux is wired
#define MUX_S2_PIN            10   // GPIO 10 (SD3)

// Optional Battery Voltage Divider on A0? (Set true only if A0 measures battery instead of flex)
#define BATTERY_MONITOR_PIN   -1

// ============================================================================
// 3. SAFETY & TIMING LIMITS
// ============================================================================
#define DEFAULT_VIBRATION_MS  1200
#define MIN_VIBRATION_MS      150
#define MAX_VIBRATION_MS      5000   // Hard fail-safe shutoff cap (5 seconds)
#define WATCHDOG_TIMEOUT_MS   6000   // Force all motors OFF if loop exceeds safe window

#endif // TOUCH_CONFIG_H

