# 11 – Bugs and Technical Issues

1. **Cross-Language Translation Violates Project Rule (`aiProvider.js`, `AIMessageService.js`, `CommunicationScreen.jsx`, `MessageProcessingScreen.jsx`, `LanguageSettingsScreen.jsx`)**
   - *Issue:* `buildSystemPrompt(targetLanguage)` in `backend/services/aiProvider.js` instructs the LLM to translate text into `targetLanguage`, and UI screens expose separate `preferredInputLang` / `preferredOutputLang` translation controls.
   - *Requirement Rule:* "Do not introduce an unnecessary translation step. The output language must match the original speaker's language."

2. **Dynamic Tailwind Classes Purged in `frontend/src/screens/LandingPage.jsx`**
   - *Issue:* Lines 269–272 and 329–331 construct class names dynamically (`border-${feature.color}-500/40`, `bg-${feature.color}-500/20`, `text-${step.color}-400`). Tailwind CSS v3 JIT only emits static class names found in source text, so those hover borders/icons lose styling in production builds.

3. **Missing `/favicon.svg` Referenced in `frontend/index.html`**
   - *Issue:* `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` returns 404 because `frontend/public/favicon.svg` does not exist.

4. **Unverified Battery Divider Calibration in `firmware/TOUCH_ESP32/TOUCH_ESP32.ino`**
   - *Issue:* `BATTERY_MONITOR_PIN` defaults to `-1` (`null`); if enabled, the `1800..2600` ADC mapping assumes a specific 2:1 resistor divider and must be calibrated for the actual Li-ion circuit.

5. **Unverified `x-user-id` Trust in `backend/server.js`**
   - *Issue:* `resolveUserId` accepts raw `x-user-id` headers whenever `Authorization: Bearer` is absent or `FIREBASE_WEB_API_KEY` is unset. Suitable for local demo mode, but unsafe for multi-tenant cloud deployment.

6. **Hardcoded LAN IP in `frontend/.env`**
   - *Issue:* `VITE_API_URL=http://10.133.156.103:5000` is tied to a specific past local IP; if the developer's machine IP changes, `apiClient.js` will fail to reach the backend unless updated to `http://localhost:5000` or the current LAN IP.

7. **Large Single Frontend Chunk (`vite build` Warning)**
   - *Issue:* `dist/assets/index-*.js` is `560.94 kB` (>500 kB Vite warning) because all 22 screens are eagerly imported in `App.jsx`.

8. **No Hardware Task Watchdog Configured in `TOUCH_ESP32.ino`**
   - *Issue:* The motor safety timer uses a non-blocking `millis()` loop watchdog, but does not enable the ESP32 hardware `esp_task_wdt` to recover from Wi-Fi/I2C hangs.
