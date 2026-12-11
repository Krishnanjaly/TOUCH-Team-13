/**
 * config.h
 * Hardware, Wi-Fi, and Safety Configuration for TOUCH ESP32 Firmware.
 *
 * IMPORTANT HARDWARE SAFETY:
 *  - NEVER connect vibration motors directly to ESP32 GPIO pins (max 12 mA recommended).
 *  - Always drive motors via logic-level N-channel MOSFETs (e.g. IRLZ44N / 2N7002 / AO3400)
 *    with 220 Ohm gate resistors, 10k Ohm gate pulldown resistors, and 1N4148/1N5819
 *    flyback diodes across each motor coil.
 *  - Power motors from an external 3.7V-5V supply sharing common GND with the ESP32.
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
// 2. SAFE GPIO PIN ASSIGNMENTS (ESP32 DevKit V1 / WROOM-32)
// ============================================================================
// Six boot-safe, PWM-capable GPIOs for the 6 MOSFET motor driver channels (M1..M6 -> Dots 1..6).
// Avoids strapping pins GPIO 0, 2, 5, 12, 15 and flash pins GPIO 6..11.
//   M1 (Dot 1 - Left Index)   : GPIO 13
//   M2 (Dot 2 - Left Middle)  : GPIO 14
//   M3 (Dot 3 - Left Ring)    : GPIO 27
//   M4 (Dot 4 - Right Index)  : GPIO 26
//   M5 (Dot 5 - Right Middle) : GPIO 25
//   M6 (Dot 6 - Right Ring)   : GPIO 18
#define MOTOR_1_PIN           13
#define MOTOR_2_PIN           14
#define MOTOR_3_PIN           27
#define MOTOR_4_PIN           26
#define MOTOR_5_PIN           25
#define MOTOR_6_PIN           18

// Hardware I2C for MPU6050 Accelerometer + Gyroscope
#define MPU_SDA_PIN           21
#define MPU_SCL_PIN           22
#define MPU6050_ADDR          0x68

// IR Proximity Sensor Digital Input (Active LOW on common FC-51 / TCRT5000 modules)
#define IR_ENABLED            true
#define IR_SENSOR_PIN         23
#define IR_ACTIVE_LOW         true

// 6 Native ESP32 ADC1 Flex Sensor Channels (ADC1 works cleanly alongside Wi-Fi)
// Note: GPIO 34, 35, 36 (VP), 39 (VN) are input-only and ideal for analog flex dividers.
#define FLEX_CH_0_PIN         32
#define FLEX_CH_1_PIN         33
#define FLEX_CH_2_PIN         34
#define FLEX_CH_3_PIN         35
#define FLEX_CH_4_PIN         36
#define FLEX_CH_5_PIN         39
#define ADC_MAX_VALUE         4095.0f

// Optional Battery Voltage Divider Pin (-1 if battery monitoring is not wired)
#define BATTERY_MONITOR_PIN   -1

// ============================================================================
// 3. SAFETY & TIMING LIMITS
// ============================================================================
#define DEFAULT_VIBRATION_MS  1200
#define MIN_VIBRATION_MS      150
#define MAX_VIBRATION_MS      5000   // Hard fail-safe shutoff cap (5 seconds)
#define WATCHDOG_TIMEOUT_MS   6000   // Force all motors OFF if loop exceeds safe window

#endif // TOUCH_CONFIG_H
