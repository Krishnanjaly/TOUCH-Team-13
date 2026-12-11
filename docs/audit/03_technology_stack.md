# 03 – Technology Stack

## 1. Verified Software Dependencies

### Frontend (`TOUCH/frontend/package.json`)
| Package / Tool | Version | Role in Project |
|---|---|---|
| `react` / `react-dom` | `^18.2.0` | UI component framework |
| `vite` | `^5.1.6` (built with `5.4.21`) | Dev server (`:3000`) and production bundler |
| `@vitejs/plugin-react` | `^4.2.1` | React Fast Refresh / JSX transform |
| `tailwindcss` | `^3.4.1` | Utility-first dark UI styling |
| `autoprefixer` / `postcss` | `^10.4.18` / `^8.4.35` | CSS processing |
| `lucide-react` | `^0.344.0` | UI iconography |
| `firebase` | `^12.19.0` | Client Authentication (Email/Password + Google OAuth) |

### Backend (`TOUCH/backend/package.json`)
| Package / Tool | Version | Role in Project |
|---|---|---|
| Node.js Runtime | `v20.20.0` (verified locally) | Server runtime + native `fetch`, `FormData`, `Blob`, `node:test` |
| `express` | `^4.19.2` | REST API server (`:5000`) |
| `mongoose` | `^9.10.0` | MongoDB ODM & schema models |
| `cors` | `^2.8.5` | Cross-origin support for Vite frontend & LAN access |
| `dotenv` | `^17.4.2` | Environment variable loading |

### Shared & Testing
- **Shared Module:** Pure ES module (`TOUCH/shared/brailleEngine.mjs`) imported by both Vite frontend and Node.js backend (`import()`).
- **Test Runner:** Built-in Node.js test runner (`node --test ../tests`).

## 2. External AI / Speech Integrations (Code Present, Credentials Unconfigured)
| Capability | Supported Providers in Code | Current Status |
|---|---|---|
| Cloud / Self-Hosted STT (`backend/services/speechProvider.js`) | OpenAI Whisper (`whisper-1`), Sarvam AI (`saaras:v2`), AI4Bharat IndicConformer (REST) | Implemented in backend; **no API keys/URL configured in `backend/.env`** |
| Browser STT Fallback (`frontend/src/services/SpeechService.js`) | Browser `SpeechRecognition` / `webkitSpeechRecognition` | Implemented; depends on Chromium-based browser & HTTPS/localhost |
| LLM Simplification (`backend/services/aiProvider.js`) | Google Gemini (`gemini-2.0-flash`), Groq (`llama-3.1-8b-instant`), OpenAI (`gpt-4o-mini`), Custom/Ollama | Implemented in backend; **no API keys/URL configured in `backend/.env`** |
| Speaker Extraction / Diarization | None | **Not implemented** |

## 3. Embedded / Hardware Stack (`TOUCH/firmware/TOUCH_NodeMCU/`)
| Technology | Purpose | Status |
|---|---|---|
| Arduino ESP8266 Core (`ESP8266WiFi`, `ESP8266WebServer`) | Wi-Fi AP/STA & HTTP REST server | Written in `.ino`; **not compiled/flashed on hardware** |
| `Wire` (Software I2C) | MPU6050 register communication | Written in `.ino`; **untested on physical IMU** |
| `ArduinoJson` (v6/v7) | JSON request parsing & response serialization | Required external Arduino library |
