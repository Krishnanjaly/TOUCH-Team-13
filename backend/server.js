/**
 * TOUCH Backend API Server with MongoDB & Mongoose Integration
 * File Location: TOUCH/backend/server.js
 *
 * Provides:
 *  - Configurable Speech-to-Text transcription (/api/speech/transcribe)
 *  - Configurable AI message simplification (/api/ai/simplify)
 *  - Verified Bharati & English Braille encoding (/api/braille/encode)
 *  - User-scoped profile, learning progress, device registration, communication sessions, and logs
 *  - Automatic MongoDB Atlas / local JSON file fallback persistence
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const dns = require('dns');

const { transcribeAudio, getSpeechProviderStatus } = require('./services/speechProvider');
const { simplifyMessage, getAIProviderStatus } = require('./services/aiProvider');
const { createStorage } = require('./services/storage');

// Fix Node.js Windows SRV DNS lookup issues for MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('Could not set custom DNS servers:', e.message);
}

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/touch_db';

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use('/api/speech/transcribe', express.raw({ type: 'audio/*', limit: '25mb' }));

// --- MONGODB CONNECTION ---
let isMongoConnected = false;

async function connectDatabase() {
  if (process.env.DISABLE_MONGODB === 'true') {
    isMongoConnected = false;
    return false;
  }
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    isMongoConnected = true;
    console.log(`[MongoDB] Connected successfully`);
    return true;
  } catch (err) {
    isMongoConnected = false;
    console.warn(`[MongoDB Warning] Could not connect (${err.message}). Using JSON file fallback.`);
    return false;
  }
}

const storage = createStorage(() => isMongoConnected);

// Shared ESM Braille engine loader
let brailleEnginePromise = null;
function getBrailleEngine() {
  if (!brailleEnginePromise) {
    const enginePath = path.join(__dirname, '..', 'shared', 'brailleEngine.mjs');
    brailleEnginePromise = import(`file://${enginePath.replace(/\\/g, '/')}`);
  }
  return brailleEnginePromise;
}

// --- USER IDENTITY RESOLUTION ---
async function resolveUserId(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const firebaseApiKey = process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY;

  if (authHeader.startsWith('Bearer ') && firebaseApiKey && !firebaseApiKey.includes('YOUR_')) {
    const idToken = authHeader.slice(7).trim();
    if (idToken) {
      try {
        const lookupRes = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
            signal: AbortSignal.timeout(4000),
          }
        );
        if (lookupRes.ok) {
          const data = await lookupRes.json();
          const uid = data?.users?.[0]?.localId;
          if (uid) {
            req.userId = uid;
            req.authVerified = true;
            return next();
          }
        }
      } catch (err) {
        console.warn('[Auth] Firebase token verification skipped:', err.message);
      }
    }
  }

  const headerUserId = req.headers['x-user-id'];
  const cleanId =
    typeof headerUserId === 'string' && headerUserId.trim()
      ? headerUserId.trim().replace(/[^a-zA-Z0-9_@.-]/g, '_').slice(0, 128)
      : 'default_user';

  req.userId = cleanId;
  req.authVerified = false;
  return next();
}

app.use('/api', resolveUserId);

// --- HEALTH & CAPABILITIES ---
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TOUCH Backend Service',
    database: isMongoConnected ? 'MongoDB Connected' : 'JSON File Storage (Fallback)',
    providers: {
      speech: getSpeechProviderStatus(),
      ai: getAIProviderStatus(),
    },
    timestamp: new Date().toISOString(),
  });
});

// --- SPEECH TO TEXT ---
app.post('/api/speech/transcribe', async (req, res) => {
  try {
    let audioBuffer = null;
    let mimeType = req.headers['content-type'] || 'audio/webm';
    let language = req.query.language || 'auto';
    let provider = req.query.provider || 'auto';

    if (Buffer.isBuffer(req.body)) {
      audioBuffer = req.body;
    } else if (req.body && typeof req.body === 'object') {
      const { audioBase64, mimeType: bodyMime, language: bodyLang, provider: bodyProvider } = req.body;
      if (bodyMime) mimeType = bodyMime;
      if (bodyLang) language = bodyLang;
      if (bodyProvider) provider = bodyProvider;

      if (typeof audioBase64 === 'string' && audioBase64.trim()) {
        const cleaned = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
        audioBuffer = Buffer.from(cleaned, 'base64');
      }
    }

    const result = await transcribeAudio({ audioBuffer, mimeType, language, provider });
    await storage.addLog(req.userId, 'SPEECH_TRANSCRIBED', {
      provider: result.provider,
      detectedLanguage: result.detectedLanguage,
      charCount: result.text.length,
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      success: false,
      code: err.code || 'TRANSCRIPTION_FAILED',
      fallbackHint: status === 503 ? 'web_speech_api' : undefined,
      error: err.message,
    });
  }
});

// --- AI MESSAGE SIMPLIFICATION ---
app.post('/api/ai/simplify', async (req, res) => {
  try {
    const { text, targetLanguage = 'en', sourceLanguage = 'auto', provider = 'auto' } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        error: 'Request body must include non-empty "text".',
      });
    }

    const result = await simplifyMessage({ text, targetLanguage, sourceLanguage, provider });
    await storage.addLog(req.userId, 'AI_SIMPLIFIED', {
      provider: result.provider,
      detectedLanguage: result.detectedLanguage,
      targetLanguage: result.targetLanguage,
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      success: false,
      code: err.code || 'AI_SIMPLIFY_FAILED',
      error: err.message,
    });
  }
});

// --- VERIFIED BRAILLE ENCODING ---
app.post('/api/braille/encode', async (req, res) => {
  try {
    const { text, system = 'bharati', language = 'auto', useCapitalSign = false } = req.body || {};
    if (typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        error: 'Request body must include string "text".',
      });
    }

    const { encodeTextToBraille } = await getBrailleEngine();
    const encoded = encodeTextToBraille(text, { system, language, useCapitalSign });
    return res.json({ success: true, ...encoded });
  } catch (err) {
    return res.status(500).json({
      success: false,
      code: 'BRAILLE_ENCODE_FAILED',
      error: err.message,
    });
  }
});

// --- USER PROFILE ---
app.get('/api/profile', async (req, res) => {
  try {
    const data = await storage.getProfile(req.userId);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/profile', async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ success: false, error: 'Profile payload must be an object.' });
    }
    const data = await storage.saveProfile(req.userId, req.body);
    return res.json({ success: true, message: `Profile updated (${data.db})`, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// --- SESSION LOGS ---
app.get('/api/logs', async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const data = await storage.getLogs(req.userId, limit);
    return res.json({ success: true, count: data.logs.length, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/logs', async (req, res) => {
  try {
    const { event, details } = req.body || {};
    const data = await storage.addLog(req.userId, event, details);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// --- LEARNING PROGRESS & PRACTICE ---
app.get('/api/learning/progress', async (req, res) => {
  try {
    const data = await storage.getLearningProgress(req.userId);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/learning/practice', async (req, res) => {
  try {
    const { character, accuracy, isFullyCorrect, language, source, lessonId } = req.body || {};
    if (character === undefined || accuracy === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Practice payload requires "character" and "accuracy".',
      });
    }
    const data = await storage.recordPracticeAttempt(req.userId, {
      character,
      accuracy,
      isFullyCorrect,
      language,
      source,
      lessonId,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/learning/lesson-complete', async (req, res) => {
  try {
    const { lessonId, character } = req.body || {};
    if (!lessonId && !character) {
      return res.status(400).json({ success: false, error: 'Requires "lessonId" or "character".' });
    }
    const data = await storage.markLessonCompleted(req.userId, { lessonId, character });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// --- DEVICE REGISTRATION & STATUS ---
app.get('/api/device/status', async (req, res) => {
  try {
    const data = await storage.getDevice(req.userId);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/device/register', async (req, res) => {
  try {
    const payload = req.body || {};
    const data = await storage.registerDevice(req.userId, payload);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// --- COMMUNICATION SESSIONS ---
app.get('/api/communication/sessions', async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const data = await storage.getCommunicationSessions(req.userId, limit);
    return res.json({ success: true, count: data.sessions.length, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/communication/sessions', async (req, res) => {
  try {
    const payload = req.body || {};
    const data = await storage.saveCommunicationSession(req.userId, payload);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

async function startServer() {
  await connectDatabase();
  return app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`TOUCH Backend Server running on http://localhost:${PORT}`);
    console.log(`Database Mode: ${isMongoConnected ? 'MongoDB Connected' : 'JSON File Fallback'}`);
    console.log(`====================================================`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, connectDatabase, startServer };
