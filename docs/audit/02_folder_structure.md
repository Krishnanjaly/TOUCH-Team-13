# 02 – Existing Folder Structure

Excluding `node_modules/`, `.git/`, and `frontend/dist/`, the repository at `C:\Users\HP\Krishna\Projects\TOUCH\TOUCH\` contains the following structure:

```text
TOUCH/
├── .gitignore
├── API_DOCUMENTATION.md
├── HARDWARE_SETUP.md
├── README.md
├── TESTING.md
├── backend/
│   ├── .env                          # Local port & MongoDB Atlas URI (secret)
│   ├── .env.example                  # Template for backend, STT, and LLM env vars
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js                     # Express REST API entry point
│   ├── data/                         # Runtime JSON fallback storage directory (gitignored *.json)
│   └── services/
│       ├── aiProvider.js             # LLM simplification provider abstraction
│       ├── speechProvider.js         # Cloud/self-hosted STT provider abstraction
│       └── storage.js                # Mongoose schemas + JSON file fallback persistence
├── firmware/
│   └── TOUCH_NodeMCU/
│       ├── TOUCH_NodeMCU.ino         # ESP8266 Wi-Fi HTTP REST firmware
│       └── config.h                  # Wi-Fi, GPIO pin, and safety watchdog configuration
├── frontend/
│   ├── .env                          # Frontend IP, API URL, demo flag, placeholder Firebase keys
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx                   # Screen router, auth guard, and app shell
│       ├── firebase.js               # Conditional Firebase client initialization
│       ├── index.css                 # Tailwind directives & glassmorphism styles
│       ├── main.jsx                  # React 18 root mount
│       ├── components/
│       │   ├── BrailleDotDisplay.jsx # 6-dot Braille cell visual widget
│       │   ├── FingerHandMap.jsx     # Left/Right 6-finger motor & flex visualization
│       │   ├── Header.jsx            # Top bar with back/menu, status badge, demo toggle
│       │   ├── Navigation.jsx        # Slide-over 20-item drawer & 5-tab floating bottom dock
│       │   └── StatusBadge.jsx       # ConnectionStatusBadge & LanguageBadge
│       ├── context/
│       │   ├── AppContext.jsx        # Global app state, profile, learning stats, device state
│       │   └── AuthContext.jsx       # Firebase + Local Demo/Guest authentication context
│       ├── screens/
│       │   ├── AboutScreen.jsx
│       │   ├── BrailleOutputScreen.jsx
│       │   ├── BrailleSettingsScreen.jsx
│       │   ├── CommunicationScreen.jsx
│       │   ├── DeviceSettingsScreen.jsx
│       │   ├── FeedbackScreen.jsx
│       │   ├── FingerBrailleTrainingScreen.jsx
│       │   ├── GloveConnectionScreen.jsx
│       │   ├── HelpScreen.jsx
│       │   ├── HomeScreen.jsx
│       │   ├── LandingPage.jsx
│       │   ├── LanguageSettingsScreen.jsx
│       │   ├── LearningProgressScreen.jsx
│       │   ├── LiveSpeechScreen.jsx
│       │   ├── LoginScreen.jsx
│       │   ├── MessageProcessingScreen.jsx
│       │   ├── OnboardingScreen.jsx
│       │   ├── PassiveLearningScreen.jsx
│       │   ├── PracticeModeScreen.jsx
│       │   ├── ProfileScreen.jsx
│       │   ├── SplashScreen.jsx
│       │   └── UserSetupScreen.jsx
│       └── services/
│           ├── AIMessageService.js
│           ├── BrailleService.js
│           ├── FingerBrailleService.js
│           ├── LanguageService.js
│           ├── NodeMCUService.js
│           ├── SpeechService.js
│           └── apiClient.js
├── shared/
│   └── brailleEngine.mjs             # Canonical English & Bharati Braille encoder
└── tests/
    ├── backend.test.mjs              # Express API, validation & user isolation tests
    ├── braille.test.mjs              # English, Hindi & Malayalam Braille mapping tests
    ├── nodemcu.test.mjs              # NodeMCU HTTP client & sequence controller tests
    └── services.test.mjs             # Language detection & flex sensor calibration tests
```

## Notes on Nested & Missing Folders
- **No Python / FastAPI / ML directory exists** in the repository (despite being conceptual for speaker extraction or local Whisper/IndicConformer hosting).
- **No `frontend/public/` or `favicon.svg` file exists**, even though `frontend/index.html` references `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`.
- **No circuit schematic or PCB diagram directory exists** (`docs/diagrams/` or KiCad/Fritzing files are absent).
