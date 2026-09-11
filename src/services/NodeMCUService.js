/**
 * NodeMCUService.js
 * 
 * Modular Wi-Fi & REST communication service for TOUCH Glove (NodeMCU).
 * Strictly avoids BLE as per system architecture updates.
 * Supports mock Demo Mode for hardware-independent operation.
 */

class NodeMCUService {
  constructor() {
    this.demoMode = true;
    this.ipAddress = '192.168.4.1';
    this.connected = true; // Default connected in demo mode
    this.signalStrength = -45; // dBm
    this.batteryLevel = 88; // %
    this.motorsStatus = [false, false, false, false, false, false];
    this.flexSensors = [0.1, 0.05, 0.08, 0.12, 0.07, 0.09];
    this.irPersonDetected = true;
    this.listeners = new Set();
  }

  setDemoMode(enabled) {
    this.demoMode = enabled;
    this.notifyListeners();
  }

  setIpAddress(ip) {
    this.ipAddress = ip;
    this.notifyListeners();
  }

  async connect() {
    if (this.demoMode) {
      await new Promise(resolve => setTimeout(resolve, 600));
      this.connected = true;
      this.notifyListeners();
      return { success: true, message: 'Connected to TOUCH Glove (Demo Mode)' };
    }

    try {
      const response = await fetch(`http://${this.ipAddress}/status`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(3000)
      });
      if (response.ok) {
        const data = await response.json();
        this.connected = true;
        this.batteryLevel = data.battery || 90;
        this.notifyListeners();
        return { success: true, data };
      }
      throw new Error('NodeMCU returned non-OK status');
    } catch (err) {
      this.connected = false;
      this.notifyListeners();
      return { success: false, error: err.message || 'Connection failed' };
    }
  }

  async disconnect() {
    this.connected = false;
    this.notifyListeners();
    return { success: true };
  }

  async getDeviceStatus() {
    if (this.demoMode) {
      return {
        connected: this.connected,
        ipAddress: this.ipAddress,
        signalStrength: this.signalStrength,
        batteryLevel: this.batteryLevel,
        mode: 'Demo Mode',
        irPersonDetected: this.irPersonDetected,
        flexSensors: [...this.flexSensors]
      };
    }

    try {
      const response = await fetch(`http://${this.ipAddress}/status`);
      const data = await response.json();
      this.connected = true;
      return { connected: true, ...data };
    } catch {
      this.connected = false;
      return { connected: false, ipAddress: this.ipAddress };
    }
  }

  async sendBraillePattern(pattern, durationMs = 1200) {
    // pattern: [dot1, dot2, dot3, dot4, dot5, dot6] booleans or 0/1
    const normalized = pattern.map(val => (val ? 1 : 0));
    this.motorsStatus = normalized.map(val => Boolean(val));
    this.notifyListeners();

    if (this.demoMode) {
      console.log(`[NodeMCU Demo] Transmitting Braille pattern: [${normalized.join(', ')}] duration: ${durationMs}ms`);
      // Simulate motor run duration
      setTimeout(() => {
        this.motorsStatus = [false, false, false, false, false, false];
        this.notifyListeners();
      }, durationMs);
      return { success: true, pattern: normalized, mode: 'demo' };
    }

    try {
      const response = await fetch(`http://${this.ipAddress}/braille`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pattern: normalized, duration: durationMs })
      });
      const resData = await response.json();
      return { success: true, data: resData };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async testMotor(motorIndex) {
    // motorIndex: 0..5 (Dot 1 to Dot 6)
    const pattern = [0, 0, 0, 0, 0, 0];
    pattern[motorIndex] = 1;
    return this.sendBraillePattern(pattern, 1000);
  }

  async testAllMotors() {
    return this.sendBraillePattern([1, 1, 1, 1, 1, 1], 1500);
  }

  async getSensorData() {
    if (this.demoMode) {
      return {
        flexSensors: this.flexSensors,
        irPersonDetected: this.irPersonDetected
      };
    }

    try {
      const response = await fetch(`http://${this.ipAddress}/sensors`);
      return await response.json();
    } catch (err) {
      return { flexSensors: [0,0,0,0,0,0], irPersonDetected: false, error: err.message };
    }
  }

  simulateFlexInput(pattern) {
    // pattern: array of 6 booleans
    // Maps boolean to flex threshold (e.g. 0.85 flexed vs 0.1 relaxed)
    this.flexSensors = pattern.map(isFlexed => (isFlexed ? 0.88 + Math.random() * 0.08 : 0.08 + Math.random() * 0.05));
    this.notifyListeners();
    return [...this.flexSensors];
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
      motorsStatus: this.motorsStatus,
      batteryLevel: this.batteryLevel,
      signalStrength: this.signalStrength,
      flexSensors: this.flexSensors,
      irPersonDetected: this.irPersonDetected
    };
    this.listeners.forEach(fn => fn(state));
  }
}

export const nodeMCUService = new NodeMCUService();
export default nodeMCUService;
