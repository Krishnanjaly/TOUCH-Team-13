/**
 * NodeMCUService.js
 *
 * Wi-Fi REST communication service for TOUCH Glove (NodeMCU ESP8266).
 * Also manages the sequential 6-motor tactile playback queue with pause, resume,
 * replay, next/prev, stop, and concurrency locking.
 * Supports optional Demo Simulation Mode without pretending hardware is connected.
 */

class NodeMCUService {
  constructor() {
    const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
    this.demoMode = env.VITE_DEFAULT_DEMO_MODE !== 'false';
    this.ipAddress = env.VITE_NODEMCU_DEFAULT_IP || '192.168.4.1';
    this.connected = this.demoMode;
    this.signalStrength = -45;
    this.batteryLevel = 88;
    this.motorsStatus = [false, false, false, false, false, false];
    this.flexSensors = [0.08, 0.05, 0.07, 0.1, 0.06, 0.09];
    this.rawFlexSensors = [82, 51, 72, 102, 61, 92];
    this.mpu6050 = {
      available: false,
      accel: { x: 0, y: 0, z: 9.81 },
      gyro: { x: 0, y: 0, z: 0 },
      orientation: 'Steady / Flat',
    };
    this.irPersonDetected = false;
    this.irDistanceCm = null;
    this.lastError = null;
    this.listeners = new Set();

    // Sequential tactile playback state
    this.sequenceState = {
      isPlaying: false,
      isPaused: false,
      currentIndex: 0,
      totalCells: 0,
      activeChar: null,
      runToken: 0,
    };
    this.sequenceListeners = new Set();
    this._motorResetTimer = null;
  }

  _baseUrl() {
    const clean = (this.ipAddress || '192.168.4.1').replace(/^https?:\/\//i, '').replace(/\/$/, '');
    return `http://${clean}`;
  }

  setDemoMode(enabled) {
    this.demoMode = Boolean(enabled);
    this.lastError = null;
    if (!this.demoMode) {
      // Do not falsely claim hardware is connected until GET /status succeeds
      this.connected = false;
    } else {
      this.connected = true;
    }
    this.notifyListeners();
  }

  setIpAddress(ip) {
    if (typeof ip === 'string' && ip.trim()) {
      this.ipAddress = ip.trim();
      this.notifyListeners();
    }
  }

  async connect() {
    this.lastError = null;
    if (this.demoMode) {
      await new Promise((r) => setTimeout(r, 350));
      this.connected = true;
      this.notifyListeners();
      return { success: true, mode: 'demo', message: 'Connected in Demo Simulation Mode (virtual glove)' };
    }

    try {
      const response = await fetch(`${this._baseUrl()}/status`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(3500),
      });
      if (!response.ok) {
        throw new Error(`NodeMCU returned HTTP ${response.status}`);
      }
      const data = await response.json();
      this.connected = true;
      this.signalStrength = data.rssi ?? data.signalStrength ?? -55;
      this.batteryLevel = data.battery ?? data.batteryLevel ?? null;
      if (Array.isArray(data.motors)) {
        this.motorsStatus = data.motors.map(Boolean);
      }
      this.notifyListeners();
      return { success: true, mode: 'hardware', data, message: `Connected to NodeMCU at ${this.ipAddress}` };
    } catch (err) {
      this.connected = false;
      this.lastError = err.message || 'Connection failed';
      this.notifyListeners();
      return { success: false, mode: 'hardware', error: this.lastError };
    }
  }

  async disconnect() {
    await this.stopSequence();
    this.connected = false;
    this.notifyListeners();
    return { success: true };
  }

  async getDeviceStatus() {
    if (this.demoMode) {
      return {
        connected: this.connected,
        demoMode: true,
        ipAddress: this.ipAddress,
        signalStrength: this.signalStrength,
        batteryLevel: this.batteryLevel,
        motorsStatus: [...this.motorsStatus],
        irPersonDetected: this.irPersonDetected,
        flexSensors: [...this.flexSensors],
      };
    }

    try {
      const response = await fetch(`${this._baseUrl()}/status`, {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      this.connected = true;
      this.signalStrength = data.rssi ?? data.signalStrength ?? this.signalStrength;
      this.batteryLevel = data.battery ?? data.batteryLevel ?? null;
      if (Array.isArray(data.motors)) this.motorsStatus = data.motors.map(Boolean);
      this.lastError = null;
      this.notifyListeners();
      return { connected: true, demoMode: false, ipAddress: this.ipAddress, ...data };
    } catch (err) {
      this.connected = false;
      this.lastError = err.message;
      this.notifyListeners();
      return { connected: false, demoMode: false, ipAddress: this.ipAddress, error: err.message };
    }
  }

  async sendBraillePattern(pattern, durationMs = 1200) {
    if (!Array.isArray(pattern) || pattern.length !== 6) {
      return { success: false, error: 'Braille pattern must be a 6-element array.' };
    }
    const normalized = pattern.map((val) => (val ? 1 : 0));
    const safeDuration = Math.max(150, Math.min(5000, Number(durationMs) || 1200));

    if (this._motorResetTimer) {
      clearTimeout(this._motorResetTimer);
      this._motorResetTimer = null;
    }

    this.motorsStatus = normalized.map(Boolean);
    this.notifyListeners();

    if (this.demoMode) {
      this._motorResetTimer = setTimeout(() => {
        this.motorsStatus = [false, false, false, false, false, false];
        this.notifyListeners();
      }, safeDuration);
      return { success: true, pattern: normalized, duration: safeDuration, mode: 'demo' };
    }

    try {
      const response = await fetch(`${this._baseUrl()}/braille`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pattern: normalized, duration: safeDuration }),
        signal: AbortSignal.timeout(Math.max(4000, safeDuration + 1500)),
      });
      const resData = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(resData.error || `HTTP ${response.status}`);
      }
      this._motorResetTimer = setTimeout(() => {
        this.motorsStatus = [false, false, false, false, false, false];
        this.notifyListeners();
      }, safeDuration);
      return { success: true, pattern: normalized, duration: safeDuration, data: resData, mode: 'hardware' };
    } catch (err) {
      this.motorsStatus = [false, false, false, false, false, false];
      this.lastError = err.message;
      this.notifyListeners();
      return { success: false, error: err.message, mode: 'hardware' };
    }
  }

  async testMotor(motorIndex, durationMs = 1000) {
    const idx = Number(motorIndex);
    if (idx < 0 || idx > 5) {
      return { success: false, error: 'Motor index must be 0..5.' };
    }

    if (this.demoMode) {
      const pattern = [0, 0, 0, 0, 0, 0];
      pattern[idx] = 1;
      return this.sendBraillePattern(pattern, durationMs);
    }

    const pattern = [false, false, false, false, false, false];
    pattern[idx] = true;
    this.motorsStatus = pattern;
    this.notifyListeners();

    try {
      const response = await fetch(`${this._baseUrl()}/motor/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motor: idx + 1, duration: durationMs }),
        signal: AbortSignal.timeout(4000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      setTimeout(() => {
        this.motorsStatus = [false, false, false, false, false, false];
        this.notifyListeners();
      }, durationMs);
      return { success: true, data, mode: 'hardware' };
    } catch (err) {
      this.motorsStatus = [false, false, false, false, false, false];
      this.lastError = err.message;
      this.notifyListeners();
      return { success: false, error: err.message, mode: 'hardware' };
    }
  }

  async testAllMotors(durationMs = 1500) {
    return this.sendBraillePattern([1, 1, 1, 1, 1, 1], durationMs);
  }

  async stopAllMotors() {
    if (this._motorResetTimer) {
      clearTimeout(this._motorResetTimer);
      this._motorResetTimer = null;
    }
    this.motorsStatus = [false, false, false, false, false, false];
    this.notifyListeners();

    if (this.demoMode) {
      return { success: true, mode: 'demo' };
    }

    try {
      const response = await fetch(`${this._baseUrl()}/motor/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
        signal: AbortSignal.timeout(2500),
      });
      const data = await response.json().catch(() => ({}));
      return { success: response.ok, data, mode: 'hardware' };
    } catch (err) {
      return { success: false, error: err.message, mode: 'hardware' };
    }
  }

  async updateDeviceConfig(config = {}) {
    if (this.demoMode) {
      return { success: true, mode: 'demo', config };
    }
    try {
      const response = await fetch(`${this._baseUrl()}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        signal: AbortSignal.timeout(3000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      return { success: true, data, mode: 'hardware' };
    } catch (err) {
      return { success: false, error: err.message, mode: 'hardware' };
    }
  }

  async getSensorData() {
    if (this.demoMode) {
      return {
        demoMode: true,
        flexSensors: [...this.flexSensors],
        rawFlex: [...this.rawFlexSensors],
        mpu6050: { ...this.mpu6050 },
        irPersonDetected: this.irPersonDetected,
        irDistanceCm: this.irDistanceCm,
      };
    }

    try {
      const response = await fetch(`${this._baseUrl()}/sensors`, {
        method: 'GET',
        signal: AbortSignal.timeout(2500),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (Array.isArray(data.flexNormalized)) {
        this.flexSensors = data.flexNormalized;
      } else if (Array.isArray(data.flexSensors)) {
        this.flexSensors = data.flexSensors;
      }
      if (Array.isArray(data.rawFlex)) {
        this.rawFlexSensors = data.rawFlex;
      }
      if (data.mpu6050) {
        this.mpu6050 = {
          available: data.mpu6050.available !== false,
          accel: data.mpu6050.accel || { x: 0, y: 0, z: 0 },
          gyro: data.mpu6050.gyro || { x: 0, y: 0, z: 0 },
          orientation: data.mpu6050.orientation || this._classifyOrientation(data.mpu6050.accel),
        };
      }
      if (typeof data.irPersonDetected === 'boolean') {
        this.irPersonDetected = data.irPersonDetected;
      }
      if (data.irDistanceCm !== undefined) {
        this.irDistanceCm = data.irDistanceCm;
      }
      this.connected = true;
      this.lastError = null;
      this.notifyListeners();
      return { demoMode: false, ...data };
    } catch (err) {
      this.lastError = err.message;
      return {
        demoMode: false,
        flexSensors: [0, 0, 0, 0, 0, 0],
        mpu6050: { available: false, error: err.message },
        irPersonDetected: false,
        error: err.message,
      };
    }
  }

  _classifyOrientation(accel) {
    if (!accel) return 'Unknown';
    const { x = 0, y = 0, z = 0 } = accel;
    if (Math.abs(z) > Math.abs(x) && Math.abs(z) > Math.abs(y)) return z >= 0 ? 'Palm Down / Flat' : 'Palm Up';
    if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'Tilted Forward' : 'Tilted Back';
    return y > 0 ? 'Tilted Right' : 'Tilted Left';
  }

  simulateFlexInput(pattern) {
    this.flexSensors = pattern.map((isFlexed) =>
      isFlexed ? Number((0.86 + Math.random() * 0.1).toFixed(2)) : Number((0.06 + Math.random() * 0.06).toFixed(2))
    );
    this.rawFlexSensors = this.flexSensors.map((v) => Math.round(v * 1023));
    this.notifyListeners();
    return [...this.flexSensors];
  }

  setSimulatedIRProximity(detected) {
    this.irPersonDetected = Boolean(detected);
    this.irDistanceCm = detected ? 45 : 250;
    this.notifyListeners();
  }

  setSimulatedMPU6050(accel, gyro) {
    this.mpu6050 = {
      available: true,
      accel,
      gyro,
      orientation: this._classifyOrientation(accel),
    };
    this.notifyListeners();
  }

  // --- SEQUENTIAL 6-MOTOR TACTILE PLAYBACK CONTROLLER ---

  async playBrailleSequence(cells, options = {}) {
    if (!Array.isArray(cells) || cells.length === 0) {
      return { success: false, error: 'No Braille cells to play.' };
    }

    // Cancel any active sequence to prevent simultaneous motor commands
    const token = this.sequenceState.runToken + 1;
    const startIndex = Math.max(0, Math.min(cells.length - 1, Number(options.startIndex) || 0));
    const speed = Math.max(0.4, Math.min(2.5, Number(options.speedMultiplier) || 1.0));
    const baseDuration = Math.max(200, Number(options.vibrationDurationMs) || 1200);
    const basePause = Math.max(100, Number(options.characterPauseMs) || 450);

    const effectiveDuration = Math.round(baseDuration / speed);
    const effectivePause = Math.round(basePause / speed);

    this.sequenceState = {
      isPlaying: true,
      isPaused: false,
      currentIndex: startIndex,
      totalCells: cells.length,
      activeChar: cells[startIndex]?.char || null,
      runToken: token,
    };
    this._notifySequence();

    for (let i = startIndex; i < cells.length; i++) {
      // Wait while paused
      while (this.sequenceState.isPaused && this.sequenceState.runToken === token) {
        await new Promise((r) => setTimeout(r, 100));
      }
      if (this.sequenceState.runToken !== token || !this.sequenceState.isPlaying) {
        await this.stopAllMotors();
        return { success: false, stopped: true };
      }

      const cell = cells[i];
      this.sequenceState.currentIndex = i;
      this.sequenceState.activeChar = cell.char;
      this._notifySequence();
      if (options.onCellChange) options.onCellChange(i, cell);

      // Space cells pause briefly with motors off
      const isSpace = cell.role === 'space' || cell.pattern.every((d) => d === 0);
      if (!isSpace) {
        const res = await this.sendBraillePattern(cell.pattern, effectiveDuration);
        if (!res.success && !this.demoMode) {
          this.sequenceState.isPlaying = false;
          this._notifySequence();
          await this.stopAllMotors();
          return { success: false, error: res.error, failedAtIndex: i };
        }
        await new Promise((r) => setTimeout(r, effectiveDuration));
      } else {
        await this.stopAllMotors();
        await new Promise((r) => setTimeout(r, Math.round(effectiveDuration * 0.5)));
      }

      if (this.sequenceState.runToken !== token || !this.sequenceState.isPlaying) {
        await this.stopAllMotors();
        return { success: false, stopped: true };
      }

      // Inter-character tactile gap
      await new Promise((r) => setTimeout(r, effectivePause));
    }

    if (this.sequenceState.runToken === token) {
      this.sequenceState.isPlaying = false;
      this.sequenceState.isPaused = false;
      this._notifySequence();
      await this.stopAllMotors();
    }

    return { success: true, playedCount: cells.length - startIndex };
  }

  pauseSequence() {
    if (this.sequenceState.isPlaying) {
      this.sequenceState.isPaused = true;
      this.stopAllMotors();
      this._notifySequence();
    }
  }

  resumeSequence() {
    if (this.sequenceState.isPlaying && this.sequenceState.isPaused) {
      this.sequenceState.isPaused = false;
      this._notifySequence();
    }
  }

  async stopSequence() {
    this.sequenceState = {
      ...this.sequenceState,
      isPlaying: false,
      isPaused: false,
      runToken: this.sequenceState.runToken + 1,
    };
    this._notifySequence();
    await this.stopAllMotors();
  }

  subscribeSequence(fn) {
    this.sequenceListeners.add(fn);
    return () => this.sequenceListeners.delete(fn);
  }

  _notifySequence() {
    const snap = { ...this.sequenceState };
    this.sequenceListeners.forEach((fn) => fn(snap));
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    const state = {
      connected: this.connected,
      demoMode: this.demoMode,
      ipAddress: this.ipAddress,
      motorsStatus: [...this.motorsStatus],
      batteryLevel: this.batteryLevel,
      signalStrength: this.signalStrength,
      flexSensors: [...this.flexSensors],
      rawFlexSensors: [...this.rawFlexSensors],
      mpu6050: { ...this.mpu6050 },
      irPersonDetected: this.irPersonDetected,
      irDistanceCm: this.irDistanceCm,
      lastError: this.lastError,
    };
    this.listeners.forEach((fn) => fn(state));
  }
}

export const nodeMCUService = new NodeMCUService();
export default nodeMCUService;
