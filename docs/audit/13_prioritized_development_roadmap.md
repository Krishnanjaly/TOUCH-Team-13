# 13 – Prioritized Development Roadmap (Dependency-Ordered)

Work is ordered by technical dependencies (fixing core setup & constraints first, then speech/speaker extraction/AI, then Braille/firmware/sensors, and finally full integration & evaluation).

---

### Phase 1 – Fix Existing Code, Environment & UI Bugs
- **Objectives:** Fix Tailwind JIT class purging, add missing `favicon.svg`, align `frontend/.env` API URL, fix unsafe ESP8266 mux pins in `config.h`, and remove forced translation defaults.
- **Files to Create/Modify:** `frontend/src/screens/LandingPage.jsx`, `frontend/public/favicon.svg`, `frontend/.env`, `firmware/TOUCH_NodeMCU/config.h`, `frontend/src/App.jsx` (lazy loading).
- **Dependencies:** None (baseline cleanup).
- **Implementation Steps:** Replace dynamic Tailwind class strings with static maps; create SVG icon; move `MUX_S1_PIN`/`MUX_S2_PIN` off `GPIO 9`/`10` (use I2C expander or safe GPIOs); configure `VITE_API_URL` cleanly.
- **Expected Output:** Clean `vite build` with zero missing assets and properly styled landing cards.
- **Testing Procedure:** Run `npm run build` and visually inspect all landing cards & console for 404s.
- **Completion Criteria:** Zero purged classes, zero 404 assets, and clean production build.

### Phase 2 – Complete Multilingual Speech Recognition (EN / HI / ML)
- **Objectives:** Enable real multilingual speech-to-text with automatic language detection (`en`, `hi`, `ml`) using configured backend Whisper / Sarvam / AI4Bharat + browser fallback.
- **Files to Create/Modify:** `backend/.env`, `backend/services/speechProvider.js`, `frontend/src/services/SpeechService.js`, `frontend/src/screens/LiveSpeechScreen.jsx`.
- **Dependencies:** Phase 1; valid STT API key (or local Whisper/IndicConformer server).
- **Implementation Steps:** Configure `SPEECH_PROVIDER` and credentials in `backend/.env`; restrict/tag detected languages cleanly to `en`, `hi`, `ml`; add optional chunked recording intervals for lower latency.
- **Expected Output:** Spoken English, Hindi, and Malayalam audio produces accurate transcripts and detected language code.
- **Testing Procedure:** Test `/api/speech/transcribe` with real EN/HI/ML audio clips and browser microphone capture.
- **Completion Criteria:** Accurate transcription and language ID across all 3 languages without mocked samples.

### Phase 3 – Implement Speaker Extraction & Crowded-Environment Audio Processing
- **Objectives:** Isolate the relevant/dominant speaker's voice and suppress background noise in crowded environments before ASR.
- **Files to Create/Modify:** New `audio_service/` (Python FastAPI service: `app.py`, `denoiser.py`, `speaker_extractor.py`, `requirements.txt`), `backend/services/speechProvider.js`, `backend/server.js` (`/api/audio/process`), `frontend/src/screens/LiveSpeechScreen.jsx`, `frontend/src/screens/CommunicationScreen.jsx`.
- **Dependencies:** Phase 2; Python 3.10+ audio ML environment (`torch`, `torchaudio`, `deepfilternet`/`noisereduce`, `speechbrain` or `pyannote.audio` / WebRTC VAD).
- **Implementation Steps:** Build Python FastAPI pre-processing endpoint: (1) neural denoising, (2) VAD + speaker diarization / dominant speaker selection (or enrolled target-speaker embedding matching), (3) return cleaned single-speaker audio + speaker metadata to Node backend before STT.
- **Expected Output:** Multi-speaker noisy audio is cleaned and isolated to the target speaker before Whisper/Sarvam transcription.
- **Testing Procedure:** Evaluate SNR improvement and WER on mixed 2-speaker + background-noise test clips.
- **Completion Criteria:** Repeatable speaker isolation & noise suppression integrated into the live pipeline with graceful fallback if the Python service is offline.

### Phase 4 – Align AI Message Simplification (Same-Language Preservation)
- **Objectives:** Ensure LLM simplification preserves all facts and **outputs strictly in the speaker's detected language (`en`, `hi`, or `ml`) without translation**.
- **Files to Create/Modify:** `backend/services/aiProvider.js`, `frontend/src/services/AIMessageService.js`, `frontend/src/screens/MessageProcessingScreen.jsx`, `frontend/src/screens/CommunicationScreen.jsx`, `frontend/src/screens/LanguageSettingsScreen.jsx`.
- **Dependencies:** Phase 2; valid LLM API key (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, or local Ollama).
- **Implementation Steps:** Update `buildSystemPrompt` to forbid translation and enforce matching `sourceLanguage`; simplify UI language settings to select speech/Braille mode (`Auto` / `English` / `Hindi` / `Malayalam`) without cross-language output mismatch; configure LLM key in `backend/.env`.
- **Expected Output:** English input → simplified English; Hindi input → simplified Hindi; Malayalam input → simplified Malayalam.
- **Testing Procedure:** Run automated & live prompt tests verifying names, numbers, dates, and warnings are preserved in the same language.
- **Completion Criteria:** 100% same-language fidelity and key-detail retention on benchmark sentences in EN, HI, and ML.

### Phase 5 – Verify & Polish English, Hindi & Malayalam Bharati Braille Conversion
- **Objectives:** Validate every character rule in `shared/brailleEngine.mjs` against NIEPVD Bharati Braille and verify any edge-case Hindi/Malayalam conjuncts or symbols.
- **Files to Create/Modify:** `shared/brailleEngine.mjs`, `tests/braille.test.mjs`.
- **Dependencies:** Phase 4.
- **Implementation Steps:** Cross-check full Devanagari & Malayalam character sets (including rarer `ऍ`, `ऑ`, `ॐ`, `ൠ` if needed), expand unit test coverage to full alphabet/matra matrices.
- **Expected Output:** Verified 6-dot pattern arrays for every supported character and explicit flagging of unsupported symbols.
- **Testing Procedure:** Run `node --test tests/braille.test.mjs`.
- **Completion Criteria:** All character, matra, halant, chillu, numeral, and punctuation assertions pass.

### Phase 6 – Complete NodeMCU ESP8266 Compilation & Wi-Fi Communication
- **Objectives:** Compile, flash, and verify NodeMCU ESP8266 firmware over Wi-Fi AP/STA with the web app.
- **Files to Create/Modify:** `firmware/TOUCH_NodeMCU/config.h`, `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`, `frontend/src/services/NodeMCUService.js`.
- **Dependencies:** Phase 1; physical NodeMCU ESP8266 + Arduino IDE.
- **Implementation Steps:** Install ESP8266 board package + `ArduinoJson`, flash firmware, test `/status`, `/braille`, `/motor/test`, `/motor/stop`, `/config` via `curl` and `GloveConnectionScreen`.
- **Expected Output:** Reliable Wi-Fi connection and `<100 ms` REST round-trip in Hardware Mode.
- **Testing Procedure:** Connect laptop/phone to `TOUCH-Glove-AP` (`192.168.4.1`) and run Hardware Mode connection & ping diagnostics.
- **Completion Criteria:** Zero timeouts, valid CORS responses, and verified fail-safe motor shutoff.

### Phase 7 – Implement & Validate Six-Motor Finger Braille Output
- **Objectives:** Assemble and test the 6× MOSFET motor driver circuit and verify sequential tactile playback on all 6 fingers.
- **Files to Create/Modify:** `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`, `HARDWARE_SETUP.md`.
- **Dependencies:** Phase 6; 6 coin vibration motors, 6 MOSFETs, resistors, flyback diodes, Li-ion power + regulator.
- **Implementation Steps:** Build 6-channel MOSFET driver stage; verify boot safety (`LOW` at reset); test individual M1–M6 pulses and full-message pause/resume/replay/stop sequences.
- **Expected Output:** Crisp, non-overlapping 6-dot tactile vibrations mapped to Left/Right Index, Middle, and Ring fingers.
- **Testing Procedure:** Test each motor in `DeviceSettingsScreen` and play multi-word EN/HI/ML messages from `BrailleOutputScreen`.
- **Completion Criteria:** All 6 motors actuate reliably and stop immediately on `/motor/stop` or watchdog timeout.

### Phase 8 – Integrate Flex Sensors, MPU6050, IR Proximity & Battery Monitoring
- **Objectives:** Wire and validate physical flex sensors (via multiplexer if >1), MPU6050 IMU, IR proximity sensor, and Li-ion battery voltage divider.
- **Files to Create/Modify:** `firmware/TOUCH_NodeMCU/config.h`, `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`, `frontend/src/screens/DeviceSettingsScreen.jsx`, `frontend/src/screens/PracticeModeScreen.jsx`.
- **Dependencies:** Phase 6; physical sensors & optional `CD74HC4051` / `ADS1115`.
- **Implementation Steps:** Replace unsafe mux pins (`GPIO 9/10`), implement calibrated ADC battery percentage reading, wire MPU6050 (`D3/D4`), wire IR sensor, and calibrate flex thresholds in `DeviceSettingsScreen`.
- **Expected Output:** Live flex, accel/gyro, IR proximity, and battery telemetry updating in the UI.
- **Testing Procedure:** Perform relaxed/flexed calibration, tilt glove to check MPU6050 orientation, trigger IR sensor, and verify live practice scoring.
- **Completion Criteria:** Sensor telemetry matches physical glove movements with accurate practice pattern recognition.

### Phase 9 – Complete Auth, Cloud Database & Training Persistence
- **Objectives:** Enable live Firebase Auth, verify MongoDB Atlas storage, and confirm per-user training progress persistence across sessions.
- **Files to Create/Modify:** `frontend/.env`, `backend/.env`, `backend/server.js` (strict Bearer auth toggle), `frontend/src/context/AuthContext.jsx`.
- **Dependencies:** Phase 1; Firebase Web App & MongoDB Atlas network access.
- **Implementation Steps:** Populate Firebase keys in `frontend/.env` and `FIREBASE_WEB_API_KEY` in `backend/.env`; verify Mongoose writes to `touch_db`; test login/logout isolation between two real accounts.
- **Expected Output:** Real Firebase login + MongoDB Atlas persistence for profiles, practice attempts, devices, and communication logs.
- **Testing Procedure:** Log in as User A, complete lessons, log out, log in as User B, verify isolation, and return to User A.
- **Completion Criteria:** Zero cross-user leakage and full cloud persistence.

### Phase 10 – Complete End-to-End Integration
- **Objectives:** Connect Audio Capture → Speaker Extraction → STT → Same-Language AI Simplification → Bharati/English Braille → ESP8266 6-Motor Glove in `CommunicationScreen`.
- **Files to Create/Modify:** `frontend/src/screens/CommunicationScreen.jsx`, `frontend/src/screens/HomeScreen.jsx`.
- **Dependencies:** Phases 2–9.
- **Implementation Steps:** Wire speaker-extraction toggle & audio upload into `CommunicationScreen`, lock simplified output to speaker's language, verify end-to-end latency and error recovery.
- **Expected Output:** Single-flow live speech-to-tactile-Braille delivery in EN, HI, and ML.
- **Testing Procedure:** Speak crowded/noisy test sentences in EN, HI, and ML and verify tactile glove delivery & saved session history.
- **Completion Criteria:** End-to-end pipeline succeeds across all 3 languages in Software Integration and Hardware Modes.

### Phase 11 – Final UI/UX Improvements & Accessibility Polish
- **Objectives:** Improve screen-reader accessibility (`aria-live`, keyboard drawer Esc/focus handling), bundle splitting, and consistent workflow copy.
- **Files to Create/Modify:** `frontend/src/App.jsx`, `frontend/src/components/Navigation.jsx`, `frontend/src/screens/HelpScreen.jsx`, `frontend/src/screens/CommunicationScreen.jsx`.
- **Dependencies:** Phase 10.
- **Implementation Steps:** Add `React.lazy` + `Suspense`, `aria-live` status regions, update `HelpScreen` 13-step text to match same-language & speaker-isolation workflow.
- **Expected Output:** Accessible, fast-loading UI with zero bundle-size warnings.
- **Testing Procedure:** Keyboard-only navigation check, Lighthouse accessibility audit, and `npm run build`.
- **Completion Criteria:** Clean build and accessible interactive controls across mobile/desktop viewports.

### Phase 12 – Testing, Performance Evaluation, Documentation & Final Demo
- **Objectives:** Execute full automated + hardware benchmark suite (ASR WER, speaker extraction SNR, AI latency, Braille accuracy, Wi-Fi motor latency) and finalize B.Tech project report/documentation.
- **Files to Create/Modify:** `tests/*`, `README.md`, `HARDWARE_SETUP.md`, `API_DOCUMENTATION.md`, `TESTING.md`.
- **Dependencies:** Phase 11.
- **Implementation Steps:** Run unit, integration, React component, and physical hardware tests; record latency/accuracy metrics; update docs to reflect verified system state.
- **Expected Output:** Reproducible test logs, latency/accuracy evaluation metrics, and demonstration-ready system.
- **Testing Procedure:** Execute full Demo, Software Integration, and Hardware Mode test checklists.
- **Completion Criteria:** All automated tests pass, physical glove demo succeeds, and documentation matches implementation 100%.
