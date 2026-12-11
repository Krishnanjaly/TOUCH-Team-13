# 10 – Feature Status Matrix

Status categories used: **Completed**, **Partially implemented**, **UI only**, **Not implemented**, **Needs testing**, **Broken**.

| Feature | Status | Existing Files | Missing Work | Priority |
|---|---|---|---|---|
| **Speech recognition** | **Partially implemented** | `frontend/src/services/SpeechService.js`, `backend/services/speechProvider.js`, `LiveSpeechScreen.jsx` | Configure Whisper/Sarvam/IndicConformer API keys in `backend/.env`; test live browser mic + cloud transcription; add chunked streaming if desired | P1 |
| **Speaker extraction** | **Not implemented** | None (browser `getUserMedia` `noiseSuppression` flag only) | Implement crowded-environment target speaker extraction / diarization & neural noise suppression service + frontend speaker selection UI | P1 |
| **Language detection** | **Partially implemented** | `frontend/src/services/LanguageService.js`, `shared/brailleEngine.mjs`, `backend/services/speechProvider.js` | Acoustic language ID depends on configuring Whisper/Sarvam; text regex defaults all Latin text to `'en'` | P2 |
| **AI simplification** | **Partially implemented** | `backend/services/aiProvider.js`, `frontend/src/services/AIMessageService.js`, `MessageProcessingScreen.jsx` | Configure LLM API key in `backend/.env`; **remove cross-language translation** so output strictly matches speaker's detected language (`en`/`hi`/`ml`) | P1 |
| **Bharati Braille conversion** | **Completed** | `shared/brailleEngine.mjs`, `frontend/src/services/BrailleService.js`, `backend/server.js`, `tests/braille.test.mjs` | Unit tests pass; optionally add rare Sanskrit/Devanagari symbols (`ॐ`, `ऍ`, `ऑ`) if required | P2 |
| **NodeMCU communication** | **Needs testing** | `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`, `config.h`, `frontend/src/services/NodeMCUService.js`, `GloveConnectionScreen.jsx` | Compile and flash firmware to real ESP8266; verify CORS & REST endpoints over Wi-Fi AP/STA | P1 |
| **Motor control** | **Needs testing** | `TOUCH_NodeMCU.ino`, `NodeMCUService.js`, `BrailleOutputScreen.jsx`, `BrailleSettingsScreen.jsx` | Verify 6× MOSFET driver hardware & physical coin motors; note M6 (`GPIO 16`) lacks hardware PWM | P1 |
| **Sensor integration** | **Partially implemented** | `TOUCH_NodeMCU.ino`, `FingerBrailleService.js`, `DeviceSettingsScreen.jsx`, `PracticeModeScreen.jsx` | Fix unsafe `GPIO 9`/`10` mux defaults in `config.h`; implement real ADC battery divider calculation; test physical flex, MPU6050 & IR sensors | P2 |
| **Training module** | **Completed** | `FingerBrailleTrainingScreen.jsx`, `PracticeModeScreen.jsx`, `PassiveLearningScreen.jsx`, `FeedbackScreen.jsx`, `LearningProgressScreen.jsx`, `FingerBrailleService.js` | Test with physical glove flex sensors in Hardware Mode | P3 |
| **UI/UX** | **Partially implemented** | `frontend/src/App.jsx`, `components/*`, `screens/*` | Fix purged dynamic Tailwind classes in `LandingPage.jsx`; align language UI with no-translation rule; add missing `public/favicon.svg`; add `aria-live` & code splitting | P2 |
| **Auth & Backend DB** | **Partially implemented** | `AuthContext.jsx`, `AppContext.jsx`, `firebase.js`, `backend/server.js`, `backend/services/storage.js` | Configure real Firebase keys in `frontend/.env`; test live MongoDB Atlas connection (currently verified on JSON fallback); enforce Bearer auth in production | P2 |
