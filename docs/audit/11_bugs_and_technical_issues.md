# 11 – Bugs and Technical Issues

1. **Cross-Language Translation Violates Project Rule (`aiProvider.js`, `AIMessageService.js`, `CommunicationScreen.jsx`, `MessageProcessingScreen.jsx`, `LanguageSettingsScreen.jsx`)**
   - *Issue:* `buildSystemPrompt(targetLanguage)` in `backend/services/aiProvider.js` instructs the LLM to translate text into `targetLanguage`, and UI screens expose separate `preferredInputLang` / `preferredOutputLang` translation controls.
   - *Requirement Rule:* "Do not introduce an unnecessary translation step. The output language must match the original speaker's language."

2. **Unsafe ESP8266 Multiplexer Pins in `firmware/TOUCH_NodeMCU/config.h`**
   - *Issue:* Lines 62–63 define `MUX_S1_PIN = 9` and `MUX_S2_PIN = 10`. On ESP8266 NodeMCU boards, `GPIO 9` and `GPIO 10` connect to the internal SPI flash (`SD2`/`SD3`); enabling `USE_FLEX_MUX true` without changing these pins can crash or freeze the microcontroller.

3. **Hardcoded Battery Placeholder in `firmware/TOUCH_NodeMCU/TOUCH_NodeMCU.ino`**
   - *Issue:* Line 222 returns `doc["battery"] = 100` whenever `BATTERY_MONITOR_PIN >= 0` instead of reading and scaling an actual ADC voltage divider.

4. **Dynamic Tailwind Classes Purged in `frontend/src/screens/LandingPage.jsx`**
   - *Issue:* Lines 269–272 and 329–331 construct class names dynamically (`border-${feature.color}-500/40`, `bg-${feature.color}-500/20`, `text-${step.color}-400`). Tailwind CSS v3 JIT only emits static class names found in source text, so those hover borders/icons lose styling in production builds.

5. **Missing `/favicon.svg` Referenced in `frontend/index.html`**
   - *Issue:* `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` returns 404 because `frontend/public/favicon.svg` does not exist.

6. **IR Sensor Pin Conflicts with Serial RX (`config.h` / `TOUCH_NodeMCU.ino`)**
   - *Issue:* `IR_SENSOR_PIN = 3` (`RX`) prevents Serial RX input while `IR_ENABLED` is `true` and lacks an analog distance calculation (`irDistanceCm` is never populated by firmware).

7. **Unverified `x-user-id` Trust in `backend/server.js`**
   - *Issue:* `resolveUserId` accepts raw `x-user-id` headers whenever `Authorization: Bearer` is absent or `FIREBASE_WEB_API_KEY` is unset. Suitable for local demo mode, but unsafe for multi-tenant cloud deployment.

8. **Hardcoded LAN IP in `frontend/.env`**
   - *Issue:* `VITE_API_URL=http://10.133.156.103:5000` is tied to a specific past local IP; if the developer's machine IP changes, `apiClient.js` will fail to reach the backend unless updated to `http://localhost:5000` or the current LAN IP.

9. **Large Single Frontend Chunk (`vite build` Warning)**
   - *Issue:* `dist/assets/index-*.js` is `560.94 kB` (>500 kB Vite warning) because all 22 screens are eagerly imported in `App.jsx`.

10. **Motor 6 Hardware PWM Limitation (`TOUCH_NodeMCU.ino`)**
    - *Issue:* `GPIO 16 (D0 / MOTOR_6_PIN)` lacks hardware PWM on ESP8266, so `Low`/`Medium` tactile intensity scales PWM on M1–M5 while M6 operates digitally ON/OFF.
