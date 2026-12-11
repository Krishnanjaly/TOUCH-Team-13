import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Readable, PassThrough } from 'node:stream';

const require = createRequire(import.meta.url);
process.env.DISABLE_MONGODB = 'true';
delete process.env.OPENAI_API_KEY;
delete process.env.SARVAM_API_KEY;
delete process.env.AI4BHARAT_API_URL;
delete process.env.GEMINI_API_KEY;
delete process.env.GROQ_API_KEY;
delete process.env.AI_BASE_URL;

const { app } = require('../backend/server.js');

function invokeApp({ method = 'GET', url = '/', headers = {}, body = undefined }) {
  return new Promise((resolve, reject) => {
    const rawBody = body !== undefined ? JSON.stringify(body) : '';
    const socket = new PassThrough();
    socket.setTimeout = () => {};
    socket.remoteAddress = '127.0.0.1';

    const req = new Readable({
      read() {
        if (rawBody) this.push(rawBody);
        this.push(null);
      },
    });
    req.method = method;
    req.url = url;
    req.headers = {
      ...(body !== undefined ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(rawBody)) } : {}),
      ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])),
    };
    req.connection = socket;
    req.socket = socket;

    const resHeaders = {};
    const chunks = [];
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        resHeaders[name.toLowerCase()] = value;
      },
      getHeader(name) {
        return resHeaders[name.toLowerCase()];
      },
      removeHeader(name) {
        delete resHeaders[name.toLowerCase()];
      },
      writeHead(code, hdrs = {}) {
        this.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) {
          resHeaders[k.toLowerCase()] = v;
        }
      },
      write(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          json = null;
        }
        resolve({ status: this.statusCode, headers: resHeaders, text, json });
      },
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('GET /api/health returns service status and provider availability', async () => {
  const res = await invokeApp({ method: 'GET', url: '/api/health' });
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'ok');
  assert.ok(res.json.providers?.speech);
  assert.ok(res.json.providers?.ai);
});

test('POST /api/braille/encode encodes text and reports unsupported chars', async () => {
  const res = await invokeApp({
    method: 'POST',
    url: '/api/braille/encode',
    body: { text: 'മഴ', system: 'bharati', language: 'ml' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.equal(res.json.unicodeText, '⠍⠷');
  assert.equal(res.json.hasUnsupported, false);
});

function snapshotAndClearProviderEnv() {
  const keys = [
    'SPEECH_PROVIDER',
    'OPENAI_API_KEY',
    'SARVAM_API_KEY',
    'AI4BHARAT_API_URL',
    'AI4BHARAT_API_KEY',
    'AI_PROVIDER',
    'GEMINI_API_KEY',
    'GROQ_API_KEY',
    'AI_BASE_URL',
    'AI_API_KEY',
  ];
  const saved = {};
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(process.env, k)) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
  }
  return () => {
    for (const k of keys) {
      if (Object.prototype.hasOwnProperty.call(saved, k)) {
        process.env[k] = saved[k];
      } else {
        delete process.env[k];
      }
    }
  };
}

test('POST /api/speech/transcribe validates input, handles unconfigured 503, and calls configured provider', async () => {
  const restoreEnv = snapshotAndClearProviderEnv();
  const origFetch = globalThis.fetch;

  try {
    const emptyRes = await invokeApp({
      method: 'POST',
      url: '/api/speech/transcribe',
      body: {},
    });
    assert.equal(emptyRes.status, 400);

    const unconfRes = await invokeApp({
      method: 'POST',
      url: '/api/speech/transcribe',
      body: { audioBase64: Buffer.from('fake-audio').toString('base64'), mimeType: 'audio/webm' },
    });
    assert.equal(unconfRes.status, 503);
    assert.equal(unconfRes.json.code, 'SPEECH_PROVIDER_NOT_CONFIGURED');

    // Test configured OpenAI Whisper path with mocked upstream fetch
    process.env.OPENAI_API_KEY = 'test-key';
    globalThis.fetch = async (url) => {
      assert.match(String(url), /\/audio\/transcriptions$/);
      return {
        ok: true,
        status: 200,
        json: async () => ({ text: 'Train arrives at platform 2.', language: 'english' }),
      };
    };

    const okRes = await invokeApp({
      method: 'POST',
      url: '/api/speech/transcribe',
      body: { audioBase64: Buffer.from('audio-bytes').toString('base64'), mimeType: 'audio/webm', language: 'auto' },
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.json.text, 'Train arrives at platform 2.');
    assert.equal(okRes.json.detectedLanguage, 'en');
    assert.equal(okRes.json.provider, 'openai-whisper');
  } finally {
    globalThis.fetch = origFetch;
    restoreEnv();
  }
});

test('POST /api/ai/simplify validates input, handles unconfigured 503, parses LLM JSON output, and falls back across providers', async () => {
  const restoreEnv = snapshotAndClearProviderEnv();
  const origFetch = globalThis.fetch;

  try {
    const emptyRes = await invokeApp({
      method: 'POST',
      url: '/api/ai/simplify',
      body: { text: '   ' },
    });
    assert.equal(emptyRes.status, 400);

    const unconfRes = await invokeApp({
      method: 'POST',
      url: '/api/ai/simplify',
      body: { text: 'Tomorrow exam is postponed.', targetLanguage: 'en' },
    });
    assert.equal(unconfRes.status, 503);
    assert.equal(unconfRes.json.code, 'AI_PROVIDER_NOT_CONFIGURED');

    // Test configured Gemini path with mocked upstream fetch
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    globalThis.fetch = async (url) => {
      assert.match(String(url), /generativelanguage\.googleapis\.com/);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      detectedLanguage: 'en',
                      simplified: "Tomorrow's exam is postponed due to heavy rain.",
                      meaningPreserved: true,
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    };

    const okRes = await invokeApp({
      method: 'POST',
      url: '/api/ai/simplify',
      body: {
        text: 'Due to continuous heavy rainfall, the examination scheduled to be conducted tomorrow has been postponed.',
        targetLanguage: 'en',
      },
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.json.simplified, "Tomorrow's exam is postponed due to heavy rain.");
    assert.equal(okRes.json.meaningPreserved, true);
    assert.equal(okRes.json.provider, 'gemini');

    // Test automatic fallback to OpenAI when Gemini fails in auto mode
    process.env.OPENAI_API_KEY = 'test-openai-key';
    process.env.AI_PROVIDER = 'auto';
    globalThis.fetch = async (url) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return {
          ok: false,
          status: 400,
          json: async () => ({ error: { message: 'API key not valid' } }),
        };
      }
      assert.match(String(url), /\/chat\/completions$/);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  detectedLanguage: 'en',
                  simplified: 'Exam postponed due to rain.',
                  meaningPreserved: true,
                }),
              },
            },
          ],
        }),
      };
    };

    const fallbackRes = await invokeApp({
      method: 'POST',
      url: '/api/ai/simplify',
      body: {
        text: 'Due to continuous heavy rainfall, the examination scheduled to be conducted tomorrow has been postponed.',
        targetLanguage: 'en',
      },
    });
    assert.equal(fallbackRes.status, 200);
    assert.equal(fallbackRes.json.simplified, 'Exam postponed due to rain.');
    assert.equal(fallbackRes.json.provider, 'openai');
  } finally {
    globalThis.fetch = origFetch;
    restoreEnv();
  }
});

test('User-scoped profile, learning progress, device registration & sessions remain isolated', async () => {
  const uidA = `test_user_a_${Date.now()}`;
  const uidB = `test_user_b_${Date.now()}`;

  const profA = await invokeApp({
    method: 'POST',
    url: '/api/profile',
    headers: { 'x-user-id': uidA },
    body: { name: 'User Alpha', preferredOutputLang: 'hi' },
  });
  assert.equal(profA.status, 200);

  const profB = await invokeApp({
    method: 'GET',
    url: '/api/profile',
    headers: { 'x-user-id': uidB },
  });
  assert.notEqual(profB.json.profile.name, 'User Alpha');

  const pracA = await invokeApp({
    method: 'POST',
    url: '/api/learning/practice',
    headers: { 'x-user-id': uidA },
    body: { character: 'A', accuracy: 100, isFullyCorrect: true, language: 'en' },
  });
  assert.equal(pracA.json.progress.practiceSessions, 1);
  assert.equal(pracA.json.progress.charactersLearned, 1);
  assert.equal(pracA.json.progress.accuracy, 100);

  const learnB = await invokeApp({
    method: 'GET',
    url: '/api/learning/progress',
    headers: { 'x-user-id': uidB },
  });
  assert.equal(learnB.json.progress.practiceSessions, 0);
  assert.equal(learnB.json.progress.charactersLearned, 0);

  const devRes = await invokeApp({
    method: 'POST',
    url: '/api/device/register',
    headers: { 'x-user-id': uidA },
    body: { ipAddress: '192.168.1.55', mode: 'hardware', connected: true },
  });
  assert.equal(devRes.json.device.ipAddress, '192.168.1.55');

  const sessRes = await invokeApp({
    method: 'POST',
    url: '/api/communication/sessions',
    headers: { 'x-user-id': uidA },
    body: {
      originalText: 'Train arrives at platform 2.',
      simplifiedText: 'Train at platform 2.',
      sourceLanguage: 'en',
      outputLanguage: 'en',
      brailleSystem: 'english',
      cellCount: 20,
      transmittedToHardware: false,
    },
  });
  assert.equal(sessRes.status, 200);
});
