# 05 – Existing System Architecture

This document reconstructs the **actual architecture currently implemented on disk** (as opposed to the target proposed architecture in Deliverable 15).

## 1. System Architecture Diagram (Existing)

```mermaid
flowchart TB
    subgraph Client["React 18 + Vite Frontend (:3000)"]
        UI["22 Screens & 5 Shared Components"]
        Auth["AuthContext (Firebase / Local Demo)"]
        AppState["AppContext (Profile, Stats, Device State)"]
        Services["Frontend Services (Speech, AI, Braille, FingerBraille, NodeMCU)"]
        SharedBraille["shared/brailleEngine.mjs"]
        UI --> Auth
        UI --> AppState
        UI --> Services
        Services --> SharedBraille
    end

    subgraph BrowserAPIs["Browser Native APIs"]
        Mic["getUserMedia / MediaRecorder"]
        WebSpeech["Web Speech API (SpeechRecognition)"]
        LocalStore["localStorage (per-UID cache)"]
    end

    subgraph Backend["Express.js Backend (:5000)"]
        API["REST Routes (/api/*)"]
        SpeechMod["speechProvider.js"]
        AIMod["aiProvider.js"]
        StorageMod["storage.js"]
        API --> SpeechMod
        API --> AIMod
        API --> StorageMod
        API --> SharedBraille
    end

    subgraph Persistence["Database Layer"]
        Mongo["MongoDB Atlas (Mongoose)"]
        JsonFallback["JSON Files (backend/data/*.json)"]
        StorageMod --> Mongo
        StorageMod -.->|Fallback if DB unreachable| JsonFallback
    end

    subgraph CloudExternal["External Cloud APIs (Unconfigured in .env)"]
        CloudSTT["OpenAI Whisper / Sarvam Saaras / AI4Bharat"]
        CloudLLM["Gemini / Groq Llama 3 / OpenAI / Custom"]
        FirebaseCloud["Firebase Auth"]
    end

    subgraph Hardware["Wearable Glove (Demo Mode Active by Default)"]
        ESP["NodeMCU ESP8266 HTTP Server (:80)"]
        Motors["6 MOSFET Drivers -> 6 Vibration Motors"]
        Sensors["Flex ADC (A0) + MPU6050 (I2C) + IR (GPIO3)"]
        ESP --> Motors
        Sensors --> ESP
    end

    Services --> Mic
    Services --> WebSpeech
    AppState --> LocalStore
    Services -->|HTTP JSON| API
    Auth -.->|When configured| FirebaseCloud
    SpeechMod -.->|When API key set| CloudSTT
    AIMod -.->|When API key set| CloudLLM
    Services -->|HTTP REST over Wi-Fi| ESP
```

## 2. Data Flow Diagram (Communication Pipeline – Existing)

```mermaid
sequenceDiagram
    actor User
    participant Comm as CommunicationScreen / LiveSpeech
    participant STT as SpeechService / Backend STT
    participant AI as AIMessageService / Backend LLM
    participant Braille as brailleEngine.mjs
    participant Queue as NodeMCUService Queue
    participant Glove as ESP8266 / Demo Simulator

    User->>Comm: Click START COMMUNICATION
    Comm->>STT: Capture mic audio (Web Speech / MediaRecorder / Demo)
    STT-->>Comm: Raw transcript + detectedLanguage
    Comm->>AI: POST /api/ai/simplify (text, targetLanguage)
    AI-->>Comm: Simplified (and currently translated) text
    Comm->>Braille: encodeTextToBraille(text, system, lang)
    Braille-->>Comm: 6-dot cell sequence + unsupportedChars
    loop Each Braille Cell
        Queue->>Glove: POST /braille {pattern, duration}
        Glove-->>Queue: Motor activation ack
        Queue->>Queue: Wait duration + characterPauseMs
    end
    Comm->>Backend: POST /api/communication/sessions
```

## 3. Component & Software Module Dependency Overview

```mermaid
graph LR
    App["App.jsx"] --> AuthContext
    App --> AppContext
    App --> Screens["22 Screen Components"]
    App --> Header["Header.jsx"]
    App --> Nav["Navigation.jsx"]

    Screens --> AppContext
    Screens --> BrailleDotDisplay
    Screens --> FingerHandMap
    Screens --> StatusBadge

    AppContext --> apiClient
    AppContext --> NodeMCUService
    AppContext --> LanguageService
    AppContext --> BrailleService
    AppContext --> FingerBrailleService

    AuthContext --> firebase["firebase.js"]
    AuthContext --> apiClient

    BrailleService --> brailleEngine["shared/brailleEngine.mjs"]
    FingerBrailleService --> brailleEngine
    SpeechService --> apiClient
    SpeechService --> LanguageService
    AIMessageService --> apiClient
    AIMessageService --> LanguageService
```

## 4. Hardware Connection Overview (Documented in `firmware/TOUCH_NodeMCU/config.h`)

```mermaid
flowchart LR
    PSU["3.7V-5V External Battery + Regulator"] --> Motors["6x Coin Vibration Motors"]
    ESP["NodeMCU ESP8266"] -->|D1 GPIO5| M1["MOSFET M1 (L-Index / Dot 1)"]
    ESP -->|D2 GPIO4| M2["MOSFET M2 (L-Mid / Dot 2)"]
    ESP -->|D5 GPIO14| M3["MOSFET M3 (L-Ring / Dot 3)"]
    ESP -->|D6 GPIO12| M4["MOSFET M4 (R-Index / Dot 4)"]
    ESP -->|D7 GPIO13| M5["MOSFET M5 (R-Mid / Dot 5)"]
    ESP -->|D0 GPIO16| M6["MOSFET M6 (R-Ring / Dot 6)"]
    M1 & M2 & M3 & M4 & M5 & M6 --> Motors

    MPU["MPU6050 IMU"] <-->|D3 GPIO0 SDA / D4 GPIO2 SCL| ESP
    IR["IR Proximity Module"] -->|RX GPIO3| ESP
    Flex["Flex Sensor Divider (or CD74HC4051 Mux)"] -->|A0 ADC0| ESP
```
