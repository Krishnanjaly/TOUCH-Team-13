# TOUCH API Documentation

All backend endpoints accept `x-user-id: <uid>` or `Authorization: Bearer <firebaseIdToken>` to isolate user data.

---

## 1. Backend REST API (`http://localhost:5000`)

### `GET /api/health`
Returns database mode and configured Speech/AI provider status.
```json
{
  "status": "ok",
  "service": "TOUCH Backend Service",
  "database": "MongoDB Connected",
  "providers": {
    "speech": { "configuredProvider": "openai", "available": { "openai": true, "sarvam": false, "ai4bharat": false } },
    "ai": { "configuredProvider": "gemini", "available": { "gemini": true, "groq": false, "openai": false, "custom": false } }
  }
}
```

### `POST /api/speech/transcribe`
Transcribes audio via configured backend STT (`openai`, `sarvam`, or `ai4bharat`).
- **Request**: `{ "audioBase64": "<base64>", "mimeType": "audio/webm", "language": "auto" }` (or raw `audio/*` binary body).
- **200 Response**: `{ "success": true, "text": "...", "detectedLanguage": "en", "provider": "openai-whisper" }`
- **400**: `{ "success": false, "code": "EMPTY_AUDIO", "error": "No audio data received." }`
- **503**: `{ "success": false, "code": "SPEECH_PROVIDER_NOT_CONFIGURED", "fallbackHint": "web_speech_api" }`

### `POST /api/ai/simplify`
Simplifies and translates a transcript into `en`, `hi`, or `ml` using configured LLM (`gemini`, `groq`, `openai`, or `custom`).
- **Request**: `{ "text": "Due to continuous heavy rainfall...", "targetLanguage": "en", "sourceLanguage": "auto", "provider": "auto" }`
- **200 Response**:
```json
{
  "success": true,
  "original": "Due to continuous heavy rainfall...",
  "simplified": "Tomorrow's exam is postponed because of heavy rain.",
  "detectedLanguage": "en",
  "targetLanguage": "en",
  "meaningPreserved": true,
  "modelUsed": "gemini:gemini-2.0-flash",
  "compressionRatio": "52% reduced"
}
```
- **503**: `{ "success": false, "code": "AI_PROVIDER_NOT_CONFIGURED", "error": "..." }`

### `POST /api/braille/encode`
Encodes text using the verified English / Bharati Braille engine.
- **Request**: `{ "text": "മഴ", "system": "bharati", "language": "ml" }`
- **200 Response**: `{ "success": true, "unicodeText": "⠍⠷", "cells": [...], "unsupportedCharacters": [], "hasUnsupported": false }`

### `GET /api/profile` & `POST /api/profile`
Fetches or upserts user-scoped profile & tactile reading settings (`name`, `preferredInputLang`, `preferredOutputLang`, `brailleSystem`, `learningLevel`, `vibrationDurationMs`, `characterPauseMs`, `readingSpeedMultiplier`, `tactileIntensity`).

### `GET /api/learning/progress`, `POST /api/learning/practice`, `POST /api/learning/lesson-complete`
Tracks actual practice attempts, mastered characters, completed lessons, and rolling accuracy per user.
- **Practice Request**: `{ "character": "A", "lessonId": "en_A", "language": "en", "accuracy": 100, "isFullyCorrect": true, "source": "hardware-flex" }`

### `GET /api/device/status` & `POST /api/device/register`
Persists user's NodeMCU IP, mode (`demo` | `hardware`), sensor channel mapping, and flex calibration.

### `GET /api/communication/sessions` & `POST /api/communication/sessions`
Saves and retrieves completed end-to-end communication sessions.

### `GET /api/logs` & `POST /api/logs`
Reads or appends user-scoped activity logs.

---

## 2. NodeMCU ESP8266 REST API (`http://192.168.4.1`)

### `GET /status`
Returns connection state, Wi-Fi RSSI, battery (if monitored), MPU6050 availability, and motor states `[bool x 6]`.

### `POST /braille`
- **Request**: `{ "pattern": [1, 0, 1, 0, 0, 0], "duration": 1200 }`
- **200 Response**: `{ "success": true, "duration": 1200, "motors": [true, false, true, false, false, false] }`
- **400 Response**: Invalid JSON or non-6-element `pattern`.

### `GET /sensors`
Returns `irPersonDetected`, `rawFlex`, `flexNormalized`, and `mpu6050` (`available`, `accel`, `gyro` — or `available: false` if not wired).

### `POST /motor/test`
- **Request**: `{ "motor": 1, "duration": 1000 }` (`motor` in `1..6`).

### `POST /motor/stop`
Immediately sets all 6 motor pins `LOW`.

### `POST /config`
- **Request**: `{ "defaultDurationMs": 1200, "intensity": "High" }` (`Low` | `Medium` | `High`).

