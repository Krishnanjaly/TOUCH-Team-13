import test from 'node:test';
import assert from 'node:assert/strict';
import esp32Service from '../frontend/src/services/ESP32Service.js';

test('ESP32Service communicates with ESP32 REST endpoints and handles failures', async () => {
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
        rawFlex: [3400, 400, 480, 3600, 440, 380],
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
    esp32Service.setDemoMode(false);
    esp32Service.setIpAddress('192.168.4.1');

    const conn = await esp32Service.connect();
    assert.equal(conn.success, true);
    assert.equal(conn.mode, 'hardware');

    const sensors = await esp32Service.getSensorData();
    assert.equal(sensors.irPersonDetected, true);
    assert.equal(sensors.mpu6050.available, true);

    const brailleRes = await esp32Service.sendBraillePattern([1, 0, 1, 0, 0, 0], 200);
    assert.equal(brailleRes.success, true);

    const motorTest = await esp32Service.testMotor(1, 200);
    assert.equal(motorTest.success, true);

    const stopRes = await esp32Service.stopAllMotors();
    assert.equal(stopRes.success, true);

    const cfgRes = await esp32Service.updateDeviceConfig({ defaultDurationMs: 800, intensity: 'Medium' });
    assert.equal(cfgRes.success, true);

    const seqRes = await esp32Service.playBrailleSequence(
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
    await esp32Service.stopSequence();
    esp32Service.setDemoMode(true);
    globalThis.fetch = originalFetch;
  }
});

test('ESP32Service reports connection error cleanly when hardware IP is unreachable', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Network unreachable');
  };

  try {
    esp32Service.setDemoMode(false);
    esp32Service.setIpAddress('192.168.4.99');
    const conn = await esp32Service.connect();
    assert.equal(conn.success, false);
    assert.match(conn.error, /Network unreachable/);
  } finally {
    esp32Service.setDemoMode(true);
    globalThis.fetch = originalFetch;
  }
});
