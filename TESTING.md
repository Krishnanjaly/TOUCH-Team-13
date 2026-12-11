# TOUCH Testing & Validation Guide

## 1. Automated Unit & Integration Tests
Run all automated tests (Braille encoding, Language detection, Flex calibration/mapping, NodeMCU client, and Backend APIs):
```bash
cd TOUCH
node --test tests/*.test.mjs
```
Or from `TOUCH/backend`:
```bash
npm test
```

Verify the frontend production bundle:
```bash
cd TOUCH/frontend
npm run build
```

### Covered Test Suites
- `tests/braille.test.mjs`: 6-dot conversion, finger/motor mapping, English Grade 1 (letters, numbers, punctuation), Hindi Bharati Braille (vowels, matras, halant placement, nukta, conjuncts `क्ष`/`ज्ञ`, Danda), Malayalam Bharati Braille (`എ`/`ഏ`/`ഒ`/`ഓ`, decomposed matras, chillu letters, `റ`, `ഴ`, numerals), and explicit unsupported character reporting.
- `tests/services.test.mjs`: Language detection (`en`, `hi`, `ml`), output language restriction, flex sensor calibration/normalization, and partial (<6) configurable sensor-to-finger mapping.
- `tests/nodemcu.test.mjs`: Hardware-mode REST communication (`/status`, `/braille`, `/motor/test`, `/motor/stop`, `/sensors`, `/config`), sequential multi-cell playback, and unreachable-device error handling.
- `tests/backend.test.mjs`: `/api/health`, `/api/braille/encode`, `/api/speech/transcribe` (validation, 503 when unconfigured, mocked OpenAI Whisper flow), `/api/ai/simplify` (validation, 503 when unconfigured, mocked Gemini JSON parsing), and per-user data isolation.

---

## 2. Three Operating Modes

### A. Demo Mode
- Keep `Demo Mode ON` in the header or `Glove Connection` screen.
- Uses clearly labeled simulated speech/fallback and virtual glove responses when API keys or ESP8266 hardware are absent.

### B. Software Integration Mode (No Physical Glove)
1. Configure `GEMINI_API_KEY` (or `GROQ_API_KEY` / `OPENAI_API_KEY`) in `TOUCH/backend/.env`, and optionally `OPENAI_API_KEY` / `SARVAM_API_KEY` for cloud STT.
2. Start backend (`npm start` in `TOUCH/backend`) and frontend (`npm run dev` in `TOUCH/frontend`).
3. Keep Glove **Demo Mode ON** (or leave glove disconnected), open **Communication** or **Live Speech**, grant browser microphone permission, speak in English/Hindi/Malayalam, verify real transcription, AI simplification, and 6-dot Braille output.

### C. Hardware Mode (Physical ESP8266 Glove)
1. Flash `TOUCH/firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino` onto the NodeMCU ESP8266.
2. Connect your computer/phone to the `TOUCH-Glove-AP` Wi-Fi network (or ensure both are on the same LAN).
3. Open **Glove Connection**, toggle **Physical ESP8266 Hardware Mode**, enter the NodeMCU IP (`192.168.4.1`), and click **Reconnect & Register**.
4. Open **Device Settings** to test individual motors (`M1–M6`), check `Emergency Stop`, calibrate flex sensors, and verify MPU6050 & IR readings.
5. Run a full **Communication** pipeline and verify sequential physical motor vibration.

## Known Limitations
- Browser `Web Speech API` (`SpeechRecognition`) support varies by browser (best in Chrome/Edge) and requires HTTPS or `localhost`.
- ESP8266 `GPIO 16 (D0 / M6)` has no hardware PWM, so `M6` switches digitally ON/OFF while `M1–M5` support PWM intensity levels.
- ESP8266 has one native ADC (`A0`); reading more than one physical flex sensor requires an external analog multiplexer (`USE_FLEX_MUX true`).

