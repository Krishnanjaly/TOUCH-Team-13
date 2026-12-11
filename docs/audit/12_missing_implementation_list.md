# 12 – Missing Implementation List

## 1. AI / Speech / Audio Processing Missing Work
- **Crowded-Environment Speaker Extraction & Diarization:** No Python/ML microservice or audio processing pipeline exists to separate overlapping speakers, compute speaker embeddings, or isolate the target/relevant speaker's voice in noisy environments.
- **Neural Noise Suppression:** Only browser `getUserMedia` constraints (`noiseSuppression: true`) are set; no dedicated denoiser (e.g., RNNoise / DeepFilterNet) is integrated.
- **Live Cloud API Credentials:** No `OPENAI_API_KEY`, `SARVAM_API_KEY`, `AI4BHARAT_API_URL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, or local `AI_BASE_URL` is configured in `backend/.env`.
- **Same-Language Enforcement:** Removal of cross-language translation from `aiProvider.js` and UI workflows so output language strictly matches the speaker's detected language (`en`, `hi`, `ml`).
- **Chunked / Streaming Audio Transcription:** Current `backend-stt` path uploads audio only after clicking Stop.

## 2. Embedded & Hardware Missing Work
- **Physical ESP8266 Compilation & Flashing:** `TOUCH_NodeMCU.ino` has not been compiled in Arduino IDE or verified on hardware.
- **6× MOSFET Motor Driver Build & Bench Verification:** Schematic/BOM exists in `HARDWARE_SETUP.md`, but physical circuit assembly and oscilloscope/multimeter verification are missing.
- **6-Channel Analog Multiplexer Pin Fix & Hardware:** Safe GPIO or I2C expander (`PCF8574`) addressing for `CD74HC4051` when >1 flex sensor is wired.
- **Li-Ion Battery, TP4056 Charging/Protection & Voltage Regulator Wiring:** Hardware power subsystem and calibrated ADC battery divider logic (`BATTERY_MONITOR_PIN`) are not implemented.
- **Physical Sensor Calibration & Validation:** No physical bench tests yet for flex sensors, MPU6050 I2C (`0x68`), or IR proximity sensor.

## 3. Authentication, Database & Frontend Missing Work
- **Configured Firebase Project:** Real Firebase Web App keys in `frontend/.env` and `FIREBASE_WEB_API_KEY` in `backend/.env`.
- **Live MongoDB Atlas Verification:** Verify Mongoose connection & indexes against the Atlas cluster (`MONGODB_URI` in `backend/.env`) rather than `DISABLE_MONGODB=true` fallback.
- **UI Fixes:** Static Tailwind classes in `LandingPage.jsx`, `frontend/public/favicon.svg`, `aria-live` accessibility announcements, `React.lazy` screen splitting, and `HelpScreen.jsx` workflow alignment.
- **Automated Frontend UI & E2E Tests:** No React Testing Library / Vitest component tests or Playwright end-to-end browser tests exist yet.
