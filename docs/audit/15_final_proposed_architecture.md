# 15 – Final Proposed System Architecture

This document defines the **target architecture** that reconciles the existing TOUCH codebase with all B.Tech project requirements—specifically adding **crowded-environment speaker extraction & noise suppression** and enforcing **same-language AI simplification (no unnecessary translation)**.

## 1. Proposed End-to-End Architecture

```mermaid
flowchart TB
    subgraph UserEnv["Environment & Wearable Glove"]
        Mic["Microphone Input"]
        IR["IR Proximity Sensor (Presence Hint Only)"]
        Flex["Flex Sensors + Mux / ADS1115"]
        MPU["MPU6050 IMU"]
        Motors["6x Coin Vibration Motors via MOSFET Drivers"]
    end

    subgraph Firmware["NodeMCU ESP8266 Firmware"]
        ESP["ESP8266 HTTP REST Server (:80) + Watchdog"]
        ESP --> Motors
        IR & Flex & MPU --> ESP
    end

    subgraph Frontend["React 18 + Vite Web App (:3000)"]
        UI["TOUCH Screens (Auth, Comm, Training, Practice, Device)"]
        Playback["NodeMCUService Sequential 6-Motor Queue"]
        Braille["shared/brailleEngine.mjs (EN + HI/ML Bharati)"]
        UI --> Braille
        UI --> Playback
    end

    subgraph NodeBackend["Express.js API Gateway (:5000)"]
        Routes["/api/* Routes + Firebase Auth + User Isolation"]
        LLM["aiProvider.js (Same-Language Simplification Only)"]
        STT["speechProvider.js (Whisper / Sarvam / AI4Bharat)"]
        DB["MongoDB Atlas (Mongoose) + JSON Fallback"]
        Routes --> STT
        Routes --> LLM
        Routes --> DB
    end

    subgraph AudioML["Proposed Python Audio/ML Microservice (:8000)"]
        Denoise["Neural Denoiser (DeepFilterNet / RNNoise)"]
        Extract["VAD + Speaker Diarization / Target Speaker Extraction"]
        Denoise --> Extract
    end

    Mic -->|Audio Stream / Blob| UI
    UI -->|HTTPS / HTTP JSON| Routes
    Routes -->|Raw Noisy Audio| Denoise
    Extract -->|Isolated Primary Speaker Audio| STT
    STT -->|Transcript + Detected Lang (en/hi/ml)| LLM
    LLM -->|Simplified Text in SAME Language| UI
    Playback -->|Wi-Fi REST /braille, /sensors, /motor/stop| ESP
```

## 2. Key Architectural Corrections Over Existing System
1. **No Unnecessary Translation:**
   - Remove cross-language translation from `aiProvider.js` and pipeline screens.
   - `detectedLanguage` (`en`, `hi`, or `ml`) from ASR/text detection directly governs both the LLM simplification prompt (`outputLanguage = detectedLanguage`) and the Braille encoder (`english` for `en`, `bharati` for `hi`/`ml`).
2. **Dedicated Python Audio Pre-Processing Service (`:8000`):**
   - Handles heavy DSP/PyTorch inference (denoising + crowded-environment speaker diarization/extraction) cleanly outside the Node.js event loop, while Node.js (`:5000`) remains the unified API gateway, database controller, and LLM/STT orchestrator.
3. **Hardware Safety & Clean Pinning:**
   - Replace `GPIO 9/10` mux pins in `config.h` with an I2C expander (`PCF8574` on `D3/D4`) or external `ADS1115` I2C ADC for multi-channel flex sensors, and implement calibrated ADC battery voltage sensing.
4. **Security & Production Readiness:**
   - Enforce Firebase ID token verification in production (`REQUIRE_VERIFIED_AUTH=true`), keep all STT/LLM keys strictly in backend `.env`, and retain an explicitly labeled Demo Mode for offline academic demonstrations.
