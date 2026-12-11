# 14 – Recommended Testing Strategy

## 1. Current Verified Automated Baseline
Running `npm test` inside `TOUCH/backend` (`node --test ../tests`) executes **16 automated tests** (all 16 currently pass):
- `tests/braille.test.mjs`: English Grade 1, Hindi Bharati, Malayalam Bharati, matras, halant placement, nukta, chillu, numerals, unsupported character rejection.
- `tests/services.test.mjs`: Language detection, output language enforcement, flex calibration, normalization, and `<6` sensor-to-finger mapping.
- `tests/nodemcu.test.mjs`: Hardware-mode REST client & sequential playback (using mocked `fetch`).
- `tests/backend.test.mjs`: Express routes, `503` unconfigured provider honesty, mocked OpenAI/Gemini parsing, and `userId` isolation (using `DISABLE_MONGODB=true` JSON fallback).

## 2. Expanded Testing Strategy Across All Layers

### A. Unit Tests (Deterministic, Offline)
- Expand `braille.test.mjs` to cover full Devanagari (`अ`–`ह`) and Malayalam (`അ`–`ഹ`, `ൺ`–`ൿ`) character matrices and full-sentence round-trips.
- Add React component / hook tests (Vitest + `@testing-library/react`) for `CommunicationScreen`, `BrailleOutputScreen`, `PracticeModeScreen`, and `DeviceSettingsScreen`.

### B. AI, Speech & Speaker Extraction Evaluation
- **Speaker Extraction / Denoising:** Test with clean speech mixed with babble/crowd noise at `0 dB`, `5 dB`, `10 dB` SNR; measure SDR/SI-SNR improvement and downstream Word Error Rate (WER) across English, Hindi, and Malayalam clips.
- **LLM Simplification:** Build a 30-sentence benchmark (10 EN, 10 HI, 10 ML) containing dates, times, room/platform numbers, names, and warnings; assert:
  1. Output language == detected input language (0 unintended translations).
  2. 100% retention of numeric/named entities.
  3. Reduction in character/word count without hallucinated clauses.

### C. Backend & Database Integration Tests
- Run `backend.test.mjs` against both JSON fallback and a live test MongoDB database (`touch_db_test`), verifying unique indexes, token verification, and concurrent `POST /api/learning/practice` updates.

### D. Embedded Firmware & Hardware Bench Tests
- Compile `TOUCH_NodeMCU.ino` in Arduino IDE with strict warnings enabled.
- Verify MOSFET gate voltage (`3.3V` ON / `0V` OFF), boot behavior (all motors remain OFF during reset/flash), watchdog recovery (simulate dropped Wi-Fi during motor pulse), MPU6050 I2C scan (`0x68`), flex ADC range (`0..1023`), and IR trigger response.

### E. Three-Mode End-to-End Acceptance Tests
1. **Demo Mode:** Zero external keys/hardware; all simulated steps clearly labeled `Demo / Simulated`.
2. **Software Integration Mode:** Real mic + Speaker Extraction + STT + Same-Language LLM + MongoDB + virtual glove output.
3. **Hardware Mode:** Full physical pipeline delivering readable 6-dot Finger Braille vibrations on the ESP8266 glove.
