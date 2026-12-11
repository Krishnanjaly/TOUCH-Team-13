# 04 – Detailed File-by-File Analysis

## Root & Documentation Files
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `.gitignore` | Ignores `node_modules/`, `dist/`, `.env*`, logs, and `backend/data/*.json` | Complete |
| `README.md` | Setup guide, architecture overview, and troubleshooting | Needs update once speaker extraction & same-language simplification rules are finalized |
| `HARDWARE_SETUP.md` | Component list, pin table, MOSFET wiring schematic, and Arduino upload steps | Reflects current `config.h`; needs update for mux pins & battery divider |
| `API_DOCUMENTATION.md` | Documents Backend & NodeMCU endpoints | Matches current code on disk |
| `TESTING.md` | Documents automated tests and Demo/Software/Hardware modes | Matches current code on disk |

## Shared Engine (`TOUCH/shared/`)
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `shared/brailleEngine.mjs` | Authoritative 6-dot Braille encoder (`encodeTextToBraille`, `getPatternForSingleChar`, `normalizeForBraille`, `detectBrailleLanguage`, `FINGER_MOTOR_MAP`) for English Grade 1 and Hindi/Malayalam Bharati Braille | Verified by `braille.test.mjs`; flags unsupported characters instead of returning fake dots |

## Backend (`TOUCH/backend/`)
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `backend/package.json` | Defines `start`, `dev`, and `test` (`node --test ../tests`) scripts | Functional |
| `backend/.env` | Sets `PORT=5000` and MongoDB Atlas `MONGODB_URI` (credentials redacted) | Contains no STT or LLM API keys |
| `backend/.env.example` | Documents all `PORT`, `MONGODB_URI`, `FIREBASE_WEB_API_KEY`, `SPEECH_PROVIDER`, and `AI_PROVIDER` env vars | Complete |
| `backend/server.js` | Express server: CORS, JSON + raw audio parsing, Firebase Bearer token lookup / `x-user-id` isolation, MongoDB connect + JSON fallback, routes for health, speech, AI, Braille, profile, logs, learning, device, and communication sessions | Functional; exports `app` for testing. Note: `resolveUserId` allows unverified `x-user-id` when no Bearer token is provided |
| `backend/services/speechProvider.js` | Dispatches audio buffer to OpenAI Whisper, Sarvam Saaras, or AI4Bharat IndicConformer; returns `503 SPEECH_PROVIDER_NOT_CONFIGURED` if unconfigured | Functional abstraction; lacks speaker extraction / noise filtering |
| `backend/services/aiProvider.js` | Sends simplification prompt to Gemini, Groq, OpenAI, or custom endpoint | **Mismatch:** System prompt currently instructs translation into `targetLanguage` rather than enforcing same-language simplification |
| `backend/services/storage.js` | Defines 5 Mongoose models (`UserProfile`, `SessionLog`, `LearningProgress`, `DeviceRegistration`, `CommunicationSession`) and per-`userId` JSON file fallback in `backend/data/` | Functional in JSON fallback mode; MongoDB path untested against live Atlas cluster in sandbox |

## Firmware (`TOUCH/firmware/TOUCH_NodeMCU/`)
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `firmware/TOUCH_NodeMCU/config.h` | Defines Wi-Fi AP/STA credentials, 6 motor pins (`GPIO 5, 4, 14, 12, 13, 16`), MPU6050 I2C (`GPIO 0, 2`), IR (`GPIO 3`), `A0` flex ADC, and safety timeouts (`MAX_VIBRATION_MS=5000`) | **Issue:** When `USE_FLEX_MUX` is enabled, `MUX_S1_PIN` (`9`) and `MUX_S2_PIN` (`10`) touch ESP8266 flash pins; `BATTERY_MONITOR_PIN` is `-1` |
| `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino` | Implements HTTP server (`/status`, `/braille`, `/sensors`, `/motor/test`, `/motor/stop`, `/config`), CORS headers, non-blocking `millis()` motor watchdog, raw `Wire` MPU6050 reads, flex ADC reads, and IR digital read | Written, **not compiled or hardware-tested**; M6 (`GPIO 16`) lacks hardware PWM |

## Frontend Core, Contexts & Components (`TOUCH/frontend/src/`)
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `frontend/.env` | Configures `VITE_NODEMCU_DEFAULT_IP`, `VITE_API_URL`, `VITE_DEFAULT_DEMO_MODE=true`, and placeholder `VITE_FIREBASE_*` keys | `VITE_API_URL` is hardcoded to a LAN IP (`10.133.156.103:5000`), and Firebase keys are placeholders |
| `frontend/index.html` | Loads Google Fonts (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`) and mounts `#root` | References `/favicon.svg` which does not exist |
| `frontend/vite.config.js` | Port `3000`, `host: '0.0.0.0'`, `fs.allow: ['..']` for `shared/` | Functional |
| `frontend/src/main.jsx` & `index.css` | React 18 StrictMode mount, Tailwind layers, `.glass-card`, `.glass-nav`, keyframe animations | Functional |
| `frontend/src/firebase.js` | Initializes Firebase Auth conditionally; logs local demo mode if placeholders are present | Functional |
| `frontend/src/App.jsx` | Wraps `AuthProvider` -> `AppProvider`; auth guard redirects unauthenticated users from private screens to `landing`; renders 22 screens | Functional |
| `frontend/src/context/AuthContext.jsx` | Manages Firebase Email/Password, Google Sign-In, Guest Demo login, and `setActiveAuthUser` | Functional; runs in Local Demo Auth until `.env` is configured |
| `frontend/src/context/AppContext.jsx` | Holds `currentScreen`, `userProfile`, `learningStats`, `deviceState`, `communicationHistory`; syncs per-user state with `localStorage` and backend | Functional; seeds zero stats for new users |
| `frontend/src/components/BrailleDotDisplay.jsx` | Interactive/read-only 6-dot Braille grid | Functional |
| `frontend/src/components/FingerHandMap.jsx` | Visualizes 6 fingers (Left/Right), vibration state, and optional flex sensor percentage bars | Functional |
| `frontend/src/components/Header.jsx` | Top navigation bar with back/menu button, `ConnectionStatusBadge`, Demo Mode toggle, and Profile shortcut | Functional |
| `frontend/src/components/Navigation.jsx` | Slide-over drawer (20 items) + 5-button bottom dock (`home`, `communication`, `finger_braille_training`, `glove_connection`, `profile`) | Drawer badge says `"20 Screens"` (excludes `landing` and `login`) |
| `frontend/src/components/StatusBadge.jsx` | Renders `ConnectionStatusBadge` and `LanguageBadge` | `LanguageBadge` flag map lacks extra regional flags beyond `en/hi/ml/auto` |

## Frontend Services (`TOUCH/frontend/src/services/`)
| File | Purpose & Behavior | Status / Observations |
|---|---|---|
| `apiClient.js` | Resolves backend URL (`VITE_API_URL` or `<hostname>:5000`) and attaches `x-user-id` and Firebase `Authorization` header | Functional |
| `SpeechService.js` | Supports `auto`, `webspeech` (Browser SpeechRecognition), `backend` (MediaRecorder -> `/api/speech/transcribe`), and `demo` | Functional architecture; no speaker extraction |
| `AIMessageService.js` | Calls `POST /api/ai/simplify` with optional explicit demo fallback when `allowDemoFallback` is true | Functional; currently passes `targetLanguage` for translation |
| `BrailleService.js` | Wraps `shared/brailleEngine.mjs` | Functional |
| `LanguageService.js` | Defines `INPUT_OPTIONS`, `SUPPORTED_OUTPUT_LANGUAGES`, and Unicode-range `detectLanguage()` | Restricts output to `en`/`hi`/`ml`; `detectLanguage` defaults Latin text to `'en'` |
| `FingerBrailleService.js` | Multi-language curriculum (`en`, `hi`, `ml`), configurable `sensorMapping`, flex calibration/normalization, and `evaluatePattern()` | Functional; verified by tests |
| `NodeMCUService.js` | Hardware HTTP client + Demo simulator + concurrency-locked `playBrailleSequence()` queue | Functional; verified against mocked HTTP |

## Frontend Screens (`TOUCH/frontend/src/screens/`)
| Screen | Purpose | Status / Observations |
|---|---|---|
| `LandingPage.jsx` | Public marketing/overview page with animated 6-dot preview | **UI Bug:** Dynamic Tailwind classes (`border-${feature.color}-500/40`, etc.) are purged by Tailwind JIT |
| `LoginScreen.jsx` | Email/Password, Google Sign-In, Guest Demo access, Local Auth banner | Functional |
| `SplashScreen.jsx` & `OnboardingScreen.jsx` | Intro splash & 4-slide tutorial storing per-user `touch_onboarded_<uid>` | Functional |
| `UserSetupScreen.jsx` | Initial profile setup (`name`, languages, Braille system, level) | Functional; UI still separates input/output languages for translation |
| `HomeScreen.jsx` | Dashboard with 4 cards (Communication, Training, Practice, Device), active config, and quick stats | Functional |
| `CommunicationScreen.jsx` | Integrated 7-step speech -> AI -> Braille -> 6-motor pipeline + recent session history | **Mismatch:** Includes an output-language selector allowing translation instead of matching speaker language; no speaker isolation |
| `LiveSpeechScreen.jsx` | Dedicated speech capture screen with engine selector, permission/error banners, pause/resume/stop, editable transcript | Functional |
| `MessageProcessingScreen.jsx` | Editable original & simplified textboxes, provider selector, retry & demo fallback | **Mismatch:** Allows independent target language selection (translation) |
| `BrailleOutputScreen.jsx` | Encoded Unicode strip, unsupported char alert, cell slider, 6-dot & hand map, full-message Play/Pause/Resume/Replay/Stop + speed controls | Functional |
| `GloveConnectionScreen.jsx` | NodeMCU IP input, Demo/Hardware toggle, Connect/Ping/Disconnect, REST table, backend registration | Functional |
| `DeviceSettingsScreen.jsx` | 6-motor test buttons, Emergency Stop, IR proximity & MPU6050 display, flex calibration & channel mapping | Functional; hardware behavior untested on real ESP8266 |
| `FingerBrailleTrainingScreen.jsx` | EN/HI/ML lesson browser, glove demo pulse, mark learned, launch practice | Functional |
| `PracticeModeScreen.jsx` | Language/character picker, tap or flex-sensor input, accuracy evaluation | Functional |
| `PassiveLearningScreen.jsx` | Auto-play tactile demonstration at 1s/2s/3s intervals | Functional |
| `FeedbackScreen.jsx` | Per-finger diagnostic accuracy breakdown | Functional |
| `LearningProgressScreen.jsx` | Real backend stats, EN/HI/ML mastery grid, recent attempts list | Functional |
| `LanguageSettingsScreen.jsx` | Independent input/output language preferences | **Mismatch:** Built around cross-language translation rather than same-language output |
| `BrailleSettingsScreen.jsx` | Braille standard, pulse duration, char pause, reading speed, intensity | Functional |
| `ProfileScreen.jsx` | Profile editing, auth mode badge, replay onboarding, logout | Functional |
| `HelpScreen.jsx` & `AboutScreen.jsx` | 13-step guide, finger mapping reference, tech stack summary | Static informational screens (`HelpScreen` still describes 13 steps & translation) |

## Tests (`TOUCH/tests/`)
- `braille.test.mjs` (6 tests), `services.test.mjs` (3 tests), `nodemcu.test.mjs` (2 tests), `backend.test.mjs` (5 tests) — all 16 tests pass via `npm test` in `backend/` using in-process Express invocation and mocked upstream `fetch`.
