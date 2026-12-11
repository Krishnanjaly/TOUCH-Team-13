# 06 – Database and API Documentation Audit

## 1. Database Architecture (`TOUCH/backend/services/storage.js`)
- **Primary Database:** MongoDB via Mongoose (`^9.10.0`), configured by `MONGODB_URI` in `TOUCH/backend/.env` (credentials redacted). DNS servers `['8.8.8.8', '1.1.1.1']` are configured in `backend/server.js` for Windows SRV lookup compatibility.
- **Fallback Database:** Automatic local JSON persistence in `TOUCH/backend/data/` (`user_profiles.json`, `session_logs.json`, `learning_progress.json`, `devices.json`, `comm_sessions.json`) when MongoDB is unreachable or `DISABLE_MONGODB=true`.

### Collections / Mongoose Schemas
| Model / File | Key Fields | Indexing & Isolation |
|---|---|---|
| `UserProfile` / `user_profiles.json` | `userId`, `name`, `email`, `preferredInputLang`, `preferredOutputLang`, `brailleSystem`, `learningLevel`, `vibrationDurationMs`, `characterPauseMs`, `readingSpeedMultiplier`, `tactileIntensity`, `updatedAt` | `userId` unique index |
| `SessionLog` / `session_logs.json` | `userId`, `event`, `details` (Object), `timestamp` | `userId` index; JSON capped to last 500 entries |
| `LearningProgress` / `learning_progress.json` | `userId`, `charactersLearned`, `practiceSessions`, `accuracy`, `levelProgress`, `masteredChars[]`, `completedLessons[]`, `recentAttempts[]` (capped 30), `updatedAt` | `userId` unique index |
| `DeviceRegistration` / `devices.json` | `userId`, `deviceName`, `ipAddress`, `mode`, `connected`, `sensorMapping[6]`, `flexCalibration {min, max, threshold}`, `lastSeenAt` | `userId` unique index |
| `CommunicationSession` / `comm_sessions.json` | `userId`, `originalText`, `simplifiedText`, `sourceLanguage`, `outputLanguage`, `brailleSystem`, `cellCount`, `transmittedToHardware`, `timestamp` | `userId` index; JSON capped to last 200 entries |

### Authentication & Isolation Audit
- `resolveUserId` in `backend/server.js` verifies `Authorization: Bearer <idToken>` against Firebase Identity Toolkit (`accounts:lookup`) only if `FIREBASE_WEB_API_KEY` is configured.
- Otherwise, it reads `x-user-id` (sanitized string) and falls back to `'default_user'`.
- **Gap:** Without a strict auth enforcement flag, any caller knowing another `uid` could send `x-user-id` directly in production; acceptable for local demo/dev, requires strict Bearer token verification for production deployment.

---

## 2. Backend REST API Table (`TOUCH/backend/server.js`)
| Method | Endpoint | Request Body / Query | Response Structure | Auth / Isolation |
|---|---|---|---|---|
| `GET` | `/api/health` | None | `{ status, service, database, providers: { speech, ai }, timestamp }` | Public / `resolveUserId` |
| `POST` | `/api/speech/transcribe` | `{ audioBase64, mimeType, language, provider }` or `audio/*` raw | `200 { success, text, detectedLanguage, provider, confidence }` or `400`/`503` | `req.userId` logged |
| `POST` | `/api/ai/simplify` | `{ text, targetLanguage, sourceLanguage, provider }` | `200 { success, original, simplified, detectedLanguage, targetLanguage, meaningPreserved, modelUsed, provider, compressionRatio }` or `400`/`503` | `req.userId` logged |
| `POST` | `/api/braille/encode` | `{ text, system, language, useCapitalSign }` | `200 { success, normalizedText, system, language, cells, unicodeText, unsupportedCharacters, hasUnsupported }` | Stateless |
| `GET` | `/api/profile` | None | `{ success, db, profile }` | Scoped by `req.userId` |
| `POST` | `/api/profile` | Profile fields | `{ success, db, message, profile }` | Scoped by `req.userId` |
| `GET` | `/api/logs` | `?limit=100` | `{ success, db, count, logs }` | Scoped by `req.userId` |
| `POST` | `/api/logs` | `{ event, details }` | `{ success, db, entry }` | Scoped by `req.userId` |
| `GET` | `/api/learning/progress` | None | `{ success, db, progress }` | Scoped by `req.userId` |
| `POST` | `/api/learning/practice` | `{ character, accuracy, isFullyCorrect, language, source, lessonId }` | `{ success, db, progress }` | Scoped by `req.userId` |
| `POST` | `/api/learning/lesson-complete` | `{ lessonId, character }` | `{ success, db, progress }` | Scoped by `req.userId` |
| `GET` | `/api/device/status` | None | `{ success, db, device }` | Scoped by `req.userId` |
| `POST` | `/api/device/register` | `{ deviceName, ipAddress, mode, connected, sensorMapping, flexCalibration }` | `{ success, db, device }` | Scoped by `req.userId` |
| `GET` | `/api/communication/sessions` | `?limit=25` | `{ success, db, count, sessions }` | Scoped by `req.userId` |
| `POST` | `/api/communication/sessions` | `{ originalText, simplifiedText, sourceLanguage, outputLanguage, brailleSystem, cellCount, transmittedToHardware }` | `{ success, db, session }` | Scoped by `req.userId` |

### Missing APIs Identified
- `POST /api/audio/extract-speaker` (or Python microservice bridge for crowded-environment target speaker extraction / diarization & noise suppression).
- `DELETE` endpoints for clearing user logs or communication history.

---

## 3. NodeMCU ESP8266 REST API Table (`firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`)
| Method | Endpoint | Request Body | Response | Status |
|---|---|---|---|---|
| `GET` | `/status` | None | `{ success, device, connected, ipAddress, rssi, defaultDurationMs, intensity, mpuAvailable, battery, motors[6] }` | Implemented in `.ino`; untested on real chip |
| `POST` | `/braille` | `{ pattern: [0|1 x6], duration }` | `{ success, duration, motors[6] }` | Implemented in `.ino`; untested on real chip |
| `GET` | `/sensors` | None | `{ success, irPersonDetected, flexMuxEnabled, rawFlex[6], flexNormalized[6], mpu6050 }` | Implemented in `.ino`; untested on real chip |
| `POST` | `/motor/test` | `{ motor: 1..6, duration }` | `{ success, motor, duration }` | Implemented in `.ino`; untested on real chip |
| `POST` | `/motor/stop` | `{}` | `{ success, stopped: true }` | Implemented in `.ino`; untested on real chip |
| `POST` | `/config` | `{ defaultDurationMs, intensity }` | `{ success, defaultDurationMs, intensity, pwmDuty }` | Implemented in `.ino`; untested on real chip |
