# TOUCH – Tactile Output Using Contextual Hand Braille

TOUCH is an AI-powered multilingual assistive communication and training web application designed to help deafblind individuals perceive spoken language through 6-dot Finger Braille vibrations on a wearable NodeMCU ESP8266 tactile glove.

## Architecture

```text
Microphone / Speech Input
  ├─► Browser Web Speech API  OR  Backend STT (/api/speech/transcribe: OpenAI Whisper / Sarvam Saaras / AI4Bharat)
  ▼
Language Detection & AI Simplification (/api/ai/simplify: Gemini / Groq Llama 3 / OpenAI / Custom LLM)
  ▼
Verified Braille Encoder (shared/brailleEngine.mjs & /api/braille/encode)
  ├─► English Braille (Grade 1)
  └─► Bharati Braille (Hindi Devanagari & Malayalam)
  ▼
Sequential 6-Motor Tactile Queue (NodeMCUService.js)
  ▼
NodeMCU ESP8266 Wi-Fi REST Firmware (firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino)
  ├─► MOSFET Motor Drivers → 6 Vibration Motors (M1–M6)
  ├─► Flex Sensors (Practice feedback & calibration)
  ├─► MPU6050 IMU (Accelerometer / Gyroscope / Orientation)
  └─► IR Proximity Sensor (Nearby presence indicator)
```

## Key Features
- **Multilingual Speech-to-Text**: Configurable Speech-to-Text via OpenAI Whisper, Sarvam AI Saaras, AI4Bharat IndicConformer, or Browser Web Speech API fallback (plus explicit Demo Simulation mode).
- **AI Message Simplification**: Condenses verbose sentences into concise tactile-friendly messages in **English**, **Hindi**, or **Malayalam** while preserving critical facts (dates, times, numbers, names, warnings).
- **Verified Bharati & English Braille**: Authoritative 6-dot mappings covering vowels, consonants, dependent vowel signs (matras), halant/virama (`Dot 4`), nukta (`Dot 5`), Malayalam chillu letters, numerals (`⠼`), and punctuation. Unsupported characters are explicitly flagged rather than silently mapped to unrelated dots.
- **6-Motor Sequential Tactile Output**: Play full messages, pause, resume, replay individual characters, step forward/backward, stop immediately, and adjust pulse duration, character pause, and reading speed.
- **Finger Braille Training & Practice**: English, Hindi, and Malayalam lessons, passive auto-demonstration, interactive/flex-sensor practice, calibration, and user-scoped backend progress tracking.
- **User-Scoped Persistence**: MongoDB via Mongoose with automatic JSON file fallback (`TOUCH/backend/data/`), scoped per authenticated user ID (`x-user-id` / Firebase ID token).

## Installation & Setup

### 1. Backend Setup
```bash
cd TOUCH/backend
npm install
cp .env.example .env
```
Edit `TOUCH/backend/.env`:
- `PORT=5000`
- `MONGODB_URI`: Local MongoDB or MongoDB Atlas connection string (automatically falls back to local JSON storage if unreachable).
- **Speech Provider** (optional if using Browser Web Speech API): set `SPEECH_PROVIDER=openai|sarvam|ai4bharat` and the corresponding key (`OPENAI_API_KEY`, `SARVAM_API_KEY`, or `AI4BHARAT_API_URL`).
- **AI Simplification Provider** (required for real LLM simplification): set `AI_PROVIDER=gemini|groq|openai|custom` and the corresponding key (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, or `AI_BASE_URL`).

Start the backend:
```bash
npm start
```

### 2. Frontend Setup
```bash
cd TOUCH/frontend
npm install
cp .env.example .env
```
Edit `TOUCH/frontend/.env`:
- `VITE_NODEMCU_DEFAULT_IP=192.168.4.1`
- `VITE_API_URL=http://localhost:5000` (or your machine's LAN IP for phone access)
- `VITE_DEFAULT_DEMO_MODE=true` (`false` to start in Physical Hardware Mode)
- `VITE_FIREBASE_*`: Optional Firebase Web App credentials for cloud Email/Password and Google Sign-In. When left as placeholders, the app explicitly runs in **Local Demo Auth Mode**.

Start the frontend:
```bash
npm run dev
```

### 3. Hardware Integration
See [HARDWARE_SETUP.md](./HARDWARE_SETUP.md) for wiring, MOSFET safety circuitry, pin definitions, and flashing `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`.

## Troubleshooting
- **AI or Speech returns 503 (`*_PROVIDER_NOT_CONFIGURED`)**: Add your API key to `TOUCH/backend/.env` and restart `backend/server.js`. For speech without a server key, use Chrome/Edge with **Browser Web Speech API**, or enable **Demo Mode** for sample demonstrations.
- **Browser blocks microphone**: Ensure the app is served over `https://` or `http://localhost` (browsers restrict `getUserMedia` on plain `http://` LAN IPs).
- **Hardware Mode cannot reach NodeMCU**: Verify your device is connected to the `TOUCH-Glove-AP` Wi-Fi network (or same LAN if using STA mode) and that the target IP in **Glove Connection** matches the Serial Monitor IP.
- **MongoDB connection warning on startup**: The backend automatically uses JSON file fallback in `TOUCH/backend/data/` if MongoDB Atlas/local MongoDB is unreachable.

