/**
 * TOUCH_NodeMCU.ino
 * NodeMCU ESP8266 Wi-Fi REST Firmware for TOUCH Tactile Finger Braille Glove.
 *
 * Required Arduino Libraries (install via Arduino Library Manager):
 *  - ESP8266 Board Package (esp8266 by ESP8266 Community)
 *  - ArduinoJson (v6.x or v7.x by Benoit Blanchon)
 *  - Built-in: ESP8266WiFi, ESP8266WebServer, Wire
 *
 * REST Endpoints:
 *  - GET  /status       : Connection, Wi-Fi RSSI, battery (if available), motor status
 *  - POST /braille      : { "pattern": [1,0,1,0,0,0], "duration": 1200 }
 *  - GET  /sensors      : Flex array, MPU6050 accel/gyro, IR proximity
 *  - POST /motor/test   : { "motor": 1, "duration": 1000 }
 *  - POST /motor/stop   : Emergency motor shutoff
 *  - POST /config       : { "defaultDurationMs": 1200, "intensity": "High" }
 */

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <Wire.h>
#include <ArduinoJson.h>
#include "config.h"

ESP8266WebServer server(HTTP_SERVER_PORT);

const uint8_t MOTOR_PINS[6] = {
  MOTOR_1_PIN,
  MOTOR_2_PIN,
  MOTOR_3_PIN,
  MOTOR_4_PIN,
  MOTOR_5_PIN,
  MOTOR_6_PIN
};

bool motorStates[6] = { false, false, false, false, false, false };
unsigned long motorActiveUntilMs = 0;
unsigned long motorStartedAtMs = 0;

// Configurable runtime settings
uint16_t defaultDurationMs = DEFAULT_VIBRATION_MS;
String tactileIntensity = "High"; // "Low" | "Medium" | "High"
uint8_t pwmDuty = 255;            // 0..255 for PWM-capable pins (M1..M5)

bool mpuAvailable = false;

// ============================================================================
// MOTOR CONTROL & FAIL-SAFE WATCHDOG
// ============================================================================

void writeMotorPin(uint8_t idx, bool on) {
  if (idx >= 6) return;
  motorStates[idx] = on;

  if (!on) {
    digitalWrite(MOTOR_PINS[idx], LOW);
    return;
  }

  // GPIO 16 (D0 / MOTOR_6_PIN) does not support analogWrite hardware PWM on ESP8266
  if (MOTOR_PINS[idx] == 16 || pwmDuty >= 250) {
    digitalWrite(MOTOR_PINS[idx], HIGH);
  } else {
    analogWriteRange(255);
    analogWrite(MOTOR_PINS[idx], pwmDuty);
  }
}

void stopAllMotors(const char* reason) {
  for (uint8_t i = 0; i < 6; i++) {
    writeMotorPin(i, false);
  }
  motorActiveUntilMs = 0;
  motorStartedAtMs = 0;
  if (reason != nullptr) {
    Serial.print("[MOTOR] All OFF - ");
    Serial.println(reason);
  }
}

void activateMotorPattern(const bool pattern[6], uint16_t durationMs) {
  // Always clear prior motor command first to prevent overlapping pulses
  stopAllMotors(nullptr);

  uint16_t clamped = durationMs;
  if (clamped < MIN_VIBRATION_MS) clamped = MIN_VIBRATION_MS;
  if (clamped > MAX_VIBRATION_MS) clamped = MAX_VIBRATION_MS;

  bool anyOn = false;
  for (uint8_t i = 0; i < 6; i++) {
    if (pattern[i]) {
      writeMotorPin(i, true);
      anyOn = true;
    }
  }

  if (anyOn) {
    motorStartedAtMs = millis();
    motorActiveUntilMs = motorStartedAtMs + clamped;
    Serial.print("[MOTOR] Pattern active for ");
    Serial.print(clamped);
    Serial.println(" ms");
  }
}

void updateMotorWatchdog() {
  if (motorActiveUntilMs == 0) return;

  unsigned long now = millis();
  if ((long)(now - motorActiveUntilMs) >= 0) {
    stopAllMotors("Duration completed");
    return;
  }

  if ((now - motorStartedAtMs) > WATCHDOG_TIMEOUT_MS) {
    stopAllMotors("Fail-safe watchdog timeout");
  }
}

// ============================================================================
// MPU6050 & SENSOR HELPERS
// ============================================================================

bool initMPU6050() {
  Wire.begin(MPU_SDA_PIN, MPU_SCL_PIN);
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x75); // WHO_AM_I register
  if (Wire.endTransmission(false) != 0) {
    return false;
  }
  Wire.requestFrom((uint8_t)MPU6050_ADDR, (uint8_t)1);
  if (!Wire.available()) return false;
  uint8_t who = Wire.read();
  if (who != 0x68 && who != 0x72) {
    return false;
  }

  // Wake up MPU6050 (PWR_MGMT_1 = 0x6B -> 0)
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x6B);
  Wire.write(0x00);
  Wire.endTransmission(true);
  return true;
}

bool readMPU6050(float& ax, float& ay, float& az, float& gx, float& gy, float& gz) {
  if (!mpuAvailable) return false;

  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  if (Wire.endTransmission(false) != 0) return false;

  Wire.requestFrom((uint8_t)MPU6050_ADDR, (uint8_t)14);
  if (Wire.available() < 14) return false;

  int16_t rawAx = (Wire.read() << 8) | Wire.read();
  int16_t rawAy = (Wire.read() << 8) | Wire.read();
  int16_t rawAz = (Wire.read() << 8) | Wire.read();
  Wire.read(); Wire.read(); // Temperature
  int16_t rawGx = (Wire.read() << 8) | Wire.read();
  int16_t rawGy = (Wire.read() << 8) | Wire.read();
  int16_t rawGz = (Wire.read() << 8) | Wire.read();

  // +/- 2g sensitivity (16384 LSB/g -> m/s^2), +/- 250 deg/s (131 LSB/deg/s)
  ax = (rawAx / 16384.0f) * 9.81f;
  ay = (rawAy / 16384.0f) * 9.81f;
  az = (rawAz / 16384.0f) * 9.81f;
  gx = rawGx / 131.0f;
  gy = rawGy / 131.0f;
  gz = rawGz / 131.0f;
  return true;
}

void readFlexSensors(int rawOut[6], float normOut[6]) {
#if USE_FLEX_MUX
  for (uint8_t ch = 0; ch < 6; ch++) {
    digitalWrite(MUX_S0_PIN, (ch & 0x01) ? HIGH : LOW);
    digitalWrite(MUX_S1_PIN, (ch & 0x02) ? HIGH : LOW);
    digitalWrite(MUX_S2_PIN, (ch & 0x04) ? HIGH : LOW);
    delayMicroseconds(50);
    rawOut[ch] = analogRead(FLEX_ADC_PIN);
    normOut[ch] = constrain(rawOut[ch] / 1023.0f, 0.0f, 1.0f);
  }
#else
  rawOut[0] = analogRead(FLEX_ADC_PIN);
  normOut[0] = constrain(rawOut[0] / 1023.0f, 0.0f, 1.0f);
  for (uint8_t ch = 1; ch < 6; ch++) {
    rawOut[ch] = 0;
    normOut[ch] = 0.0f;
  }
#endif
}

bool readIRProximity() {
#if IR_ENABLED
  int val = digitalRead(IR_SENSOR_PIN);
  return IR_ACTIVE_LOW ? (val == LOW) : (val == HIGH);
#else
  return false;
#endif
}

// ============================================================================
// HTTP CORS & JSON HELPERS
// ============================================================================

void sendCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
}

void sendJson(int code, const JsonDocument& doc) {
  sendCorsHeaders();
  String body;
  serializeJson(doc, body);
  server.send(code, "application/json", body);
}

void sendError(int code, const char* msg) {
  StaticJsonDocument<192> doc;
  doc["success"] = false;
  doc["error"] = msg;
  sendJson(code, doc);
}

// ============================================================================
// REST ENDPOINT HANDLERS
// ============================================================================

void handleOptions() {
  sendCorsHeaders();
  server.send(204, "text/plain", "");
}

void handleStatus() {
  StaticJsonDocument<384> doc;
  doc["success"] = true;
  doc["device"] = "TOUCH-Glove-ESP8266";
  doc["connected"] = true;
  doc["ipAddress"] = WIFI_AP_MODE ? WiFi.softAPIP().toString() : WiFi.localIP().toString();
  doc["rssi"] = WIFI_AP_MODE ? -35 : WiFi.RSSI();
  doc["defaultDurationMs"] = defaultDurationMs;
  doc["intensity"] = tactileIntensity;
  doc["mpuAvailable"] = mpuAvailable;

  if (BATTERY_MONITOR_PIN >= 0) {
    doc["battery"] = 100; // Replace with calibrated voltage divider reading if wired
  } else {
    doc["battery"] = nullptr;
  }

  JsonArray motors = doc.createNestedArray("motors");
  for (uint8_t i = 0; i < 6; i++) {
    motors.add(motorStates[i]);
  }
  sendJson(200, doc);
}

void handleBraillePost() {
  if (!server.hasArg("plain")) {
    sendError(400, "Missing JSON body");
    return;
  }

  StaticJsonDocument<384> req;
  DeserializationError err = deserializeJson(req, server.arg("plain"));
  if (err) {
    sendError(400, "Invalid JSON payload");
    return;
  }

  JsonArray arr = req["pattern"].as<JsonArray>();
  if (arr.isNull() || arr.size() != 6) {
    sendError(400, "'pattern' must be an array of exactly 6 values (0 or 1)");
    return;
  }

  bool pattern[6];
  for (uint8_t i = 0; i < 6; i++) {
    pattern[i] = arr[i].as<int>() != 0 || arr[i].as<bool>();
  }

  uint16_t duration = req["duration"] | defaultDurationMs;
  activateMotorPattern(pattern, duration);

  StaticJsonDocument<256> res;
  res["success"] = true;
  res["duration"] = constrain(duration, MIN_VIBRATION_MS, MAX_VIBRATION_MS);
  JsonArray active = res.createNestedArray("motors");
  for (uint8_t i = 0; i < 6; i++) active.add(motorStates[i]);
  sendJson(200, res);
}

void handleMotorTestPost() {
  if (!server.hasArg("plain")) {
    sendError(400, "Missing JSON body");
    return;
  }

  StaticJsonDocument<256> req;
  if (deserializeJson(req, server.arg("plain"))) {
    sendError(400, "Invalid JSON payload");
    return;
  }

  int motorNum = req["motor"] | 0; // 1..6
  if (motorNum < 1 || motorNum > 6) {
    sendError(400, "'motor' must be between 1 and 6");
    return;
  }

  uint16_t duration = req["duration"] | 1000;
  bool pattern[6] = { false, false, false, false, false, false };
  pattern[motorNum - 1] = true;
  activateMotorPattern(pattern, duration);

  StaticJsonDocument<192> res;
  res["success"] = true;
  res["motor"] = motorNum;
  res["duration"] = constrain(duration, MIN_VIBRATION_MS, MAX_VIBRATION_MS);
  sendJson(200, res);
}

void handleMotorStopPost() {
  stopAllMotors("REST /motor/stop");
  StaticJsonDocument<128> res;
  res["success"] = true;
  res["stopped"] = true;
  sendJson(200, res);
}

void handleSensorsGet() {
  int rawFlex[6];
  float normFlex[6];
  readFlexSensors(rawFlex, normFlex);

  float ax = 0, ay = 0, az = 0, gx = 0, gy = 0, gz = 0;
  bool mpuOk = readMPU6050(ax, ay, az, gx, gy, gz);
  bool irDetected = readIRProximity();

  StaticJsonDocument<640> res;
  res["success"] = true;
  res["irPersonDetected"] = irDetected;
  res["flexMuxEnabled"] = USE_FLEX_MUX;

  JsonArray rawArr = res.createNestedArray("rawFlex");
  JsonArray normArr = res.createNestedArray("flexNormalized");
  for (uint8_t i = 0; i < 6; i++) {
    rawArr.add(rawFlex[i]);
    normArr.add(normFlex[i]);
  }

  JsonObject mpu = res.createNestedObject("mpu6050");
  mpu["available"] = mpuOk;
  if (mpuOk) {
    JsonObject acc = mpu.createNestedObject("accel");
    acc["x"] = ax; acc["y"] = ay; acc["z"] = az;
    JsonObject gyr = mpu.createNestedObject("gyro");
    gyr["x"] = gx; gyr["y"] = gy; gyr["z"] = gz;
  } else {
    mpu["error"] = "MPU6050 not detected on I2C bus";
  }

  sendJson(200, res);
}

void handleConfigPost() {
  if (!server.hasArg("plain")) {
    sendError(400, "Missing JSON body");
    return;
  }

  StaticJsonDocument<256> req;
  if (deserializeJson(req, server.arg("plain"))) {
    sendError(400, "Invalid JSON payload");
    return;
  }

  if (req.containsKey("defaultDurationMs")) {
    uint16_t d = req["defaultDurationMs"];
    defaultDurationMs = constrain(d, MIN_VIBRATION_MS, MAX_VIBRATION_MS);
  }
  if (req.containsKey("intensity")) {
    String inten = req["intensity"].as<String>();
    if (inten == "Low") {
      tactileIntensity = "Low";
      pwmDuty = 110;
    } else if (inten == "Medium") {
      tactileIntensity = "Medium";
      pwmDuty = 180;
    } else {
      tactileIntensity = "High";
      pwmDuty = 255;
    }
  }

  StaticJsonDocument<256> res;
  res["success"] = true;
  res["defaultDurationMs"] = defaultDurationMs;
  res["intensity"] = tactileIntensity;
  res["pwmDuty"] = pwmDuty;
  sendJson(200, res);
}

// ============================================================================
// SETUP & LOOP
// ============================================================================

void setup() {
  // Initialize all motor pins LOW immediately at startup for safety
  for (uint8_t i = 0; i < 6; i++) {
    pinMode(MOTOR_PINS[i], OUTPUT);
    digitalWrite(MOTOR_PINS[i], LOW);
  }

  Serial.begin(115200);
  delay(100);
  Serial.println("\n=== TOUCH NodeMCU ESP8266 Tactile Glove Booting ===");

#if IR_ENABLED
  pinMode(IR_SENSOR_PIN, INPUT);
#endif

#if USE_FLEX_MUX
  pinMode(MUX_S0_PIN, OUTPUT);
  pinMode(MUX_S1_PIN, OUTPUT);
  pinMode(MUX_S2_PIN, OUTPUT);
#endif

  mpuAvailable = initMPU6050();
  Serial.println(mpuAvailable ? "[IMU] MPU6050 detected" : "[IMU] MPU6050 not detected (will report unavailable)");

  if (WIFI_AP_MODE) {
    WiFi.mode(WIFI_AP);
    WiFi.softAP(AP_SSID, AP_PASSWORD);
    Serial.print("[Wi-Fi] AP Mode Started. SSID: ");
    Serial.print(AP_SSID);
    Serial.print(" | IP: ");
    Serial.println(WiFi.softAPIP());
  } else {
    WiFi.mode(WIFI_STA);
    WiFi.begin(STA_SSID, STA_PASSWORD);
    Serial.print("[Wi-Fi] Connecting to ");
    Serial.println(STA_SSID);
    unsigned long startAttempt = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 15000) {
      delay(300);
      Serial.print(".");
      ESP.wdtFeed();
    }
    Serial.println();
    if (WiFi.status() == WL_CONNECTED) {
      Serial.print("[Wi-Fi] Connected! IP: ");
      Serial.println(WiFi.localIP());
    } else {
      Serial.println("[Wi-Fi] STA Connection failed. Falling back to AP mode.");
      WiFi.mode(WIFI_AP);
      WiFi.softAP(AP_SSID, AP_PASSWORD);
    }
  }

  server.on("/status", HTTP_GET, handleStatus);
  server.on("/braille", HTTP_POST, handleBraillePost);
  server.on("/sensors", HTTP_GET, handleSensorsGet);
  server.on("/motor/test", HTTP_POST, handleMotorTestPost);
  server.on("/motor/stop", HTTP_POST, handleMotorStopPost);
  server.on("/config", HTTP_POST, handleConfigPost);

  // CORS preflight handlers
  server.on("/status", HTTP_OPTIONS, handleOptions);
  server.on("/braille", HTTP_OPTIONS, handleOptions);
  server.on("/sensors", HTTP_OPTIONS, handleOptions);
  server.on("/motor/test", HTTP_OPTIONS, handleOptions);
  server.on("/motor/stop", HTTP_OPTIONS, handleOptions);
  server.on("/config", HTTP_OPTIONS, handleOptions);

  server.onNotFound([]() {
    if (server.method() == HTTP_OPTIONS) {
      handleOptions();
    } else {
      sendError(404, "Endpoint not found");
    }
  });

  server.begin();
  ESP.wdtEnable(WDTO_8S);
  Serial.println("[HTTP] TOUCH REST Server ready.");
}

void loop() {
  server.handleClient();
  updateMotorWatchdog();
  ESP.wdtFeed();
}

