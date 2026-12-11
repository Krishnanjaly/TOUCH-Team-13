# 01 – Complete Project Overview

## 1. Project Identity
- **Title:** TOUCH – Tactile Output Using Contextual Hand-Braille Communication
- **Domain:** AI-powered wearable assistive communication system for deafblind individuals
- **Supported Target Languages:** English (`en`), Hindi (`hi`), and Malayalam (`ml`)
- **Braille Standards:** Standard Grade 1 English Braille and Bharati Braille (Indian National Braille Standard for Hindi and Malayalam)

## 2. Intended Communication Pipeline
The project aims to allow a deafblind user to perceive surrounding speech through a wearable 6-motor tactile Finger Braille glove:
1. Capture speech from the environment via microphone.
2. Identify and isolate the relevant speaker's voice in crowded environments (noise reduction + target speaker extraction).
3. Convert speech to text (multilingual ASR).
4. Detect the spoken language (`en`, `hi`, or `ml`).
5. Simplify lengthy or complex spoken messages using an LLM while preserving core meaning, names, numbers, dates, locations, and instructions—**in the same language as the speaker, without unnecessary translation**.
6. Encode the simplified text into verified English Braille or Bharati Braille 6-dot cells.
7. Transmit the 6-dot sequence over Wi-Fi to a NodeMCU ESP8266 controller.
8. Drive 6 coin vibration motors mapped to 6 fingers (Left Index/Middle/Ring = Dots 1–3; Right Index/Middle/Ring = Dots 4–6), with pause, resume, replay, stop, and speed controls.
9. Provide interactive Finger Braille training, passive tactile demonstrations, flex sensor practice feedback, and user progress tracking.

## 3. Current State Summary (Observed on Disk)
The workspace contains a **working full-stack web prototype** (React 18 + Vite frontend, Express + Mongoose/JSON backend, shared verified Braille engine, Arduino ESP8266 firmware sketch, and 16 passing Node.js unit/integration tests). However, several core requirements are either **unconfigured**, **missing**, or **misaligned** with the project rules:
1. **No Speaker Extraction / Crowded-Environment Audio Pipeline:** There is no speaker diarization, voice activity isolation, or target speaker extraction module (no Python/ML audio service exists).
2. **Unnecessary Cross-Language Translation Present:** `backend/services/aiProvider.js`, `AIMessageService.js`, `CommunicationScreen.jsx`, `MessageProcessingScreen.jsx`, and `LanguageSettingsScreen.jsx` currently allow/instruct the LLM to translate speech into a separate `targetLanguage` rather than preserving the speaker's detected language.
3. **External Credentials Unconfigured:** `backend/.env` has no LLM or cloud STT API keys, and `frontend/.env` uses placeholder Firebase credentials (`YOUR_FIREBASE_API_KEY`, etc.), causing auth to run in Local Demo Mode and AI/cloud-STT endpoints to return `503`.
4. **Hardware & Firmware Untested Physically:** `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino` and `config.h` exist on disk but have not been compiled/flashed onto an ESP8266; battery voltage monitoring is unimplemented (`-1`), `USE_FLEX_MUX` defaults to `false` (1 ADC channel only), and `MUX_S1_PIN`/`MUX_S2_PIN` in `config.h` reference boot/flash-sensitive pins (`GPIO 9`/`10`) if mux mode is enabled without reassignment.
