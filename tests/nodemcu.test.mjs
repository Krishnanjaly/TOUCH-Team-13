import test from 'node:test';
import assert from 'node:assert/strict';
import nodeMCUService from '../frontend/src/services/NodeMCUService.js';

test('NodeMCUService communicates with ESP8266 REST endpoints and handles failures', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];

  globalThis.fetch = async (url, options = {}) => {
    const parsed = new URL(url);
    const body = options.body ? JSON.parse(options.body) : null;
    requests.push({ method: options.method || 'GET', path: parsed.pathname, body });

    const jsonResponse = (data, status = 200) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => data,
    });

    if (parsed.pathname === '/status') {
      return jsonResponse({ success: true, connected: true, rssi: -38, battery: 92, motors: [false, false, false, false, false, false] });
    }
    if (parsed.pathname === '/braille') {
      return jsonResponse({ success: true, received: true });
    }
    if (parsed.pathname === '/motor/test') {
      return jsonResponse({ success: true, motor: body.motor });
    }
    if (parsed.pathname === '/motor/stop') {
      return jsonResponse({ success: true, stopped: true });
    }
    if (parsed.pathname === '/sensors') {
      return jsonResponse({
        success: true,
        irPersonDetected: true,
        rawFlex: [850, 100, 120, 900, 110, 95],
        flexNormalized: [0.83, 0.1, 0.12, 0.88, 0.11, 0.09],
        mpu6050: { available: true, accel: { x: 0.1, y: 0.2, z: 9.8 }, gyro: { x: 0, y: 0, z: 0 } },
      });
    }
    if (parsed.pathname === '/config') {
      return jsonResponse({ success: true });
    }
    return jsonResponse({ error: 'Not found' }, 404);
  };

  try {
    nodeMCUService.setDemoMode(false);
    nodeMCUService.setIpAddress('192.168.4.1');

    const conn = await nodeMCUService.connect();
    assert.equal(conn.success, true);
    assert.equal(conn.mode, 'hardware');

    const sensors = await nodeMCUService.getSensorData();
    assert.equal(sensors.irPersonDetected, true);
    assert.equal(sensors.mpu6050.available, true);

    const brailleRes = await nodeMCUService.sendBraillePattern([1, 0, 1, 0, 0, 0], 200);
    assert.equal(brailleRes.success, true);

    const motorTest = await nodeMCUService.testMotor(1, 200);
    assert.equal(motorTest.success, true);

    const stopRes = await nodeMCUService.stopAllMotors();
    assert.equal(stopRes.success, true);

    const cfgRes = await nodeMCUService.updateDeviceConfig({ defaultDurationMs: 800, intensity: 'Medium' });
    assert.equal(cfgRes.success, true);

    const seqRes = await nodeMCUService.playBrailleSequence(
      [
        { char: 'A', pattern: [1, 0, 0, 0, 0, 0], role: 'letter' },
        { char: 'B', pattern: [1, 1, 0, 0, 0, 0], role: 'letter' },
      ],
      { vibrationDurationMs: 200, characterPauseMs: 80, speedMultiplier: 1.0 }
    );
    assert.equal(seqRes.success, true);
    assert.equal(seqRes.playedCount, 2);

    assert.ok(requests.some((r) => r.path === '/status'));
    assert.ok(requests.some((r) => r.path === '/braille'));
    assert.ok(requests.some((r) => r.path === '/motor/test' && r.body.motor === 2));
    assert.ok(requests.some((r) => r.path === '/motor/stop'));
    assert.ok(requests.some((r) => r.path === '/sensors'));
  } finally {
    await nodeMCUService.stopSequence();
    nodeMCUService.setDemoMode(true);
    globalThis.fetch = originalFetch;
  }
});

test('NodeMCUService reports connection error cleanly when hardware IP is unreachable', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Network unreachable');
  };

  try {
    nodeMCUService.setDemoMode(false);
    nodeMCUService.setIpAddress('192.168.4.99');
    const conn = await nodeMCUService.connect();
    assert.equal(conn.success, false);
    assert.match(conn.error, /Network unreachable/);
  } finally {
    nodeMCUService.setDemoMode(true);
    globalThis.fetch = originalFetch;
  }
});
