/**
 * storage.js
 * Dual-mode persistence layer (MongoDB via Mongoose + JSON file fallback).
 * Strictly scopes profiles, learning progress, device registrations,
 * communication sessions, and logs by userId so accounts remain isolated.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FILES = {
  profiles: path.join(DATA_DIR, 'user_profiles.json'),
  logs: path.join(DATA_DIR, 'session_logs.json'),
  learning: path.join(DATA_DIR, 'learning_progress.json'),
  devices: path.join(DATA_DIR, 'devices.json'),
  sessions: path.join(DATA_DIR, 'comm_sessions.json'),
};

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(filePath, defaultVal) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (err) {
    console.error(`[Storage] Error reading ${filePath}:`, err.message);
  }
  return defaultVal;
}

function writeJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`[Storage] Error writing ${filePath}:`, err.message);
    return false;
  }
}

// --- MONGOOSE SCHEMAS ---
const userProfileSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  name: { type: String, default: 'TOUCH User' },
  email: { type: String, default: '' },
  preferredInputLang: { type: String, default: 'auto' },
  preferredOutputLang: { type: String, default: 'ml' },
  brailleSystem: { type: String, default: 'bharati' },
  learningLevel: { type: String, default: 'Beginner' },
  vibrationDurationMs: { type: Number, default: 1200 },
  characterPauseMs: { type: Number, default: 450 },
  readingSpeedMultiplier: { type: Number, default: 1.0 },
  tactileIntensity: { type: String, default: 'High' },
  updatedAt: { type: Date, default: Date.now },
});

const sessionLogSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  event: { type: String, required: true },
  details: { type: Object, default: {} },
  timestamp: { type: Date, default: Date.now },
});

const learningProgressSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  charactersLearned: { type: Number, default: 0 },
  practiceSessions: { type: Number, default: 0 },
  accuracy: { type: Number, default: 0 },
  levelProgress: { type: Number, default: 0 },
  masteredChars: { type: [String], default: [] },
  completedLessons: { type: [String], default: [] },
  recentAttempts: { type: [Object], default: [] },
  updatedAt: { type: Date, default: Date.now },
});

const deviceRegistrationSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  deviceName: { type: String, default: 'TOUCH-Glove-ESP8266' },
  ipAddress: { type: String, default: '192.168.4.1' },
  mode: { type: String, default: 'demo' },
  connected: { type: Boolean, default: false },
  sensorMapping: { type: [Number], default: [0, 1, 2, 3, 4, 5] },
  flexCalibration: { type: Object, default: { min: [0, 0, 0, 0, 0, 0], max: [1, 1, 1, 1, 1, 1], threshold: 0.5 } },
  lastSeenAt: { type: Date, default: Date.now },
});

const communicationSessionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  originalText: { type: String, default: '' },
  simplifiedText: { type: String, default: '' },
  sourceLanguage: { type: String, default: 'auto' },
  outputLanguage: { type: String, default: 'ml' },
  brailleSystem: { type: String, default: 'bharati' },
  cellCount: { type: Number, default: 0 },
  transmittedToHardware: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
});

const UserProfile = mongoose.models.UserProfile || mongoose.model('UserProfile', userProfileSchema);
const SessionLog = mongoose.models.SessionLog || mongoose.model('SessionLog', sessionLogSchema);
const LearningProgress = mongoose.models.LearningProgress || mongoose.model('LearningProgress', learningProgressSchema);
const DeviceRegistration = mongoose.models.DeviceRegistration || mongoose.model('DeviceRegistration', deviceRegistrationSchema);
const CommunicationSession = mongoose.models.CommunicationSession || mongoose.model('CommunicationSession', communicationSessionSchema);

function defaultProfile(userId) {
  return {
    userId,
    name: 'TOUCH User',
    email: '',
    preferredInputLang: 'auto',
    preferredOutputLang: 'ml',
    brailleSystem: 'bharati',
    learningLevel: 'Beginner',
    vibrationDurationMs: 1200,
    characterPauseMs: 450,
    readingSpeedMultiplier: 1.0,
    tactileIntensity: 'High',
    updatedAt: new Date().toISOString(),
  };
}

function defaultLearning(userId) {
  return {
    userId,
    charactersLearned: 0,
    practiceSessions: 0,
    accuracy: 0,
    levelProgress: 0,
    masteredChars: [],
    completedLessons: [],
    recentAttempts: [],
    updatedAt: new Date().toISOString(),
  };
}

function defaultDevice(userId) {
  return {
    userId,
    deviceName: 'TOUCH-Glove-ESP8266',
    ipAddress: '192.168.4.1',
    mode: 'demo',
    connected: false,
    sensorMapping: [0, 1, 2, 3, 4, 5],
    flexCalibration: { min: [0, 0, 0, 0, 0, 0], max: [1, 1, 1, 1, 1, 1], threshold: 0.5 },
    lastSeenAt: new Date().toISOString(),
  };
}

function createStorage(isMongoConnectedFn) {
  const isDb = () => Boolean(isMongoConnectedFn());

  async function getProfile(userId) {
    if (isDb()) {
      let doc = await UserProfile.findOne({ userId }).lean();
      if (!doc) {
        doc = await UserProfile.create(defaultProfile(userId));
        return { db: 'mongodb', profile: doc.toObject() };
      }
      return { db: 'mongodb', profile: doc };
    }
    const map = readJson(FILES.profiles, {});
    if (!map[userId]) {
      map[userId] = defaultProfile(userId);
      writeJson(FILES.profiles, map);
    }
    return { db: 'file', profile: map[userId] };
  }

  async function saveProfile(userId, updates) {
    const allowed = {
      name: updates.name,
      email: updates.email,
      preferredInputLang: updates.preferredInputLang,
      preferredOutputLang: updates.preferredOutputLang,
      brailleSystem: updates.brailleSystem,
      learningLevel: updates.learningLevel,
      vibrationDurationMs: updates.vibrationDurationMs,
      characterPauseMs: updates.characterPauseMs,
      readingSpeedMultiplier: updates.readingSpeedMultiplier,
      tactileIntensity: updates.tactileIntensity,
    };
    Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);

    if (isDb()) {
      const updated = await UserProfile.findOneAndUpdate(
        { userId },
        { $set: { ...allowed, userId, updatedAt: new Date() } },
        { new: true, upsert: true }
      ).lean();
      await addLog(userId, 'PROFILE_UPDATE', updated);
      return { db: 'mongodb', profile: updated };
    }

    const map = readJson(FILES.profiles, {});
    const updated = {
      ...(map[userId] || defaultProfile(userId)),
      ...allowed,
      userId,
      updatedAt: new Date().toISOString(),
    };
    map[userId] = updated;
    writeJson(FILES.profiles, map);
    await addLog(userId, 'PROFILE_UPDATE', updated);
    return { db: 'file', profile: updated };
  }

  async function addLog(userId, event, details = {}) {
    const safeEvent = event || 'GENERAL_ACTIVITY';
    if (isDb()) {
      const entry = await SessionLog.create({ userId, event: safeEvent, details });
      return { db: 'mongodb', entry: entry.toObject() };
    }
    const logs = readJson(FILES.logs, []);
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      event: safeEvent,
      details,
      timestamp: new Date().toISOString(),
    };
    logs.push(entry);
    writeJson(FILES.logs, logs.slice(-500));
    return { db: 'file', entry };
  }

  async function getLogs(userId, limit = 100) {
    if (isDb()) {
      const logs = await SessionLog.find({ userId }).sort({ timestamp: -1 }).limit(limit).lean();
      return { db: 'mongodb', logs };
    }
    const logs = readJson(FILES.logs, [])
      .filter((l) => l.userId === userId)
      .slice(-limit)
      .reverse();
    return { db: 'file', logs };
  }

  async function getLearningProgress(userId) {
    if (isDb()) {
      let doc = await LearningProgress.findOne({ userId }).lean();
      if (!doc) {
        doc = await LearningProgress.create(defaultLearning(userId));
        return { db: 'mongodb', progress: doc.toObject() };
      }
      return { db: 'mongodb', progress: doc };
    }
    const map = readJson(FILES.learning, {});
    if (!map[userId]) {
      map[userId] = defaultLearning(userId);
      writeJson(FILES.learning, map);
    }
    return { db: 'file', progress: map[userId] };
  }

  async function recordPracticeAttempt(userId, attempt) {
    const { progress } = await getLearningProgress(userId);
    const totalSessions = (progress.practiceSessions || 0) + 1;
    const acc = Math.max(0, Math.min(100, Number(attempt.accuracy) || 0));
    const newAccuracy = Math.round(((progress.accuracy || 0) * (progress.practiceSessions || 0) + acc) / totalSessions);

    const mastered = new Set(progress.masteredChars || []);
    if (attempt.isFullyCorrect && attempt.character) {
      mastered.add(String(attempt.character));
    }
    const masteredChars = Array.from(mastered);

    const completed = new Set(progress.completedLessons || []);
    if (attempt.lessonId) {
      completed.add(String(attempt.lessonId));
    } else if (attempt.isFullyCorrect && attempt.character) {
      completed.add(String(attempt.character));
    }
    const completedLessons = Array.from(completed);

    // Total curriculum baseline = 36 core lessons across EN/HI/ML
    const levelProgress = Math.min(100, Math.round((masteredChars.length / 36) * 100));

    const recentAttempts = [
      {
        character: attempt.character,
        accuracy: acc,
        isFullyCorrect: Boolean(attempt.isFullyCorrect),
        language: attempt.language || 'en',
        source: attempt.source || 'manual',
        timestamp: new Date().toISOString(),
      },
      ...(progress.recentAttempts || []),
    ].slice(0, 30);

    const nextProgress = {
      userId,
      charactersLearned: masteredChars.length,
      practiceSessions: totalSessions,
      accuracy: newAccuracy,
      levelProgress,
      masteredChars,
      completedLessons,
      recentAttempts,
      updatedAt: new Date().toISOString(),
    };

    if (isDb()) {
      const updated = await LearningProgress.findOneAndUpdate(
        { userId },
        { $set: nextProgress },
        { new: true, upsert: true }
      ).lean();
      await addLog(userId, 'PRACTICE_ATTEMPT', { character: attempt.character, accuracy: acc, isFullyCorrect: Boolean(attempt.isFullyCorrect) });
      return { db: 'mongodb', progress: updated };
    }

    const map = readJson(FILES.learning, {});
    map[userId] = nextProgress;
    writeJson(FILES.learning, map);
    await addLog(userId, 'PRACTICE_ATTEMPT', { character: attempt.character, accuracy: acc, isFullyCorrect: Boolean(attempt.isFullyCorrect) });
    return { db: 'file', progress: nextProgress };
  }

  async function markLessonCompleted(userId, { lessonId, character }) {
    const { progress } = await getLearningProgress(userId);
    const completed = new Set(progress.completedLessons || []);
    if (lessonId) completed.add(String(lessonId));
    const completedLessons = Array.from(completed);

    const mastered = new Set(progress.masteredChars || []);
    if (character) mastered.add(String(character));
    const masteredChars = Array.from(mastered);

    const levelProgress = Math.min(100, Math.round((masteredChars.length / 36) * 100));

    const nextProgress = {
      ...progress,
      userId,
      completedLessons,
      masteredChars,
      charactersLearned: masteredChars.length,
      levelProgress,
      updatedAt: new Date().toISOString(),
    };

    if (isDb()) {
      const updated = await LearningProgress.findOneAndUpdate(
        { userId },
        { $set: nextProgress },
        { new: true, upsert: true }
      ).lean();
      return { db: 'mongodb', progress: updated };
    }

    const map = readJson(FILES.learning, {});
    map[userId] = nextProgress;
    writeJson(FILES.learning, map);
    return { db: 'file', progress: nextProgress };
  }

  async function getDevice(userId) {
    if (isDb()) {
      let doc = await DeviceRegistration.findOne({ userId }).lean();
      if (!doc) {
        doc = await DeviceRegistration.create(defaultDevice(userId));
        return { db: 'mongodb', device: doc.toObject() };
      }
      return { db: 'mongodb', device: doc };
    }
    const map = readJson(FILES.devices, {});
    if (!map[userId]) {
      map[userId] = defaultDevice(userId);
      writeJson(FILES.devices, map);
    }
    return { db: 'file', device: map[userId] };
  }

  async function registerDevice(userId, deviceData) {
    const allowed = {
      deviceName: deviceData.deviceName,
      ipAddress: deviceData.ipAddress,
      mode: deviceData.mode,
      connected: deviceData.connected,
      sensorMapping: deviceData.sensorMapping,
      flexCalibration: deviceData.flexCalibration,
    };
    Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);

    if (isDb()) {
      const updated = await DeviceRegistration.findOneAndUpdate(
        { userId },
        { $set: { ...allowed, userId, lastSeenAt: new Date() } },
        { new: true, upsert: true }
      ).lean();
      await addLog(userId, 'DEVICE_REGISTER', updated);
      return { db: 'mongodb', device: updated };
    }

    const map = readJson(FILES.devices, {});
    const updated = {
      ...(map[userId] || defaultDevice(userId)),
      ...allowed,
      userId,
      lastSeenAt: new Date().toISOString(),
    };
    map[userId] = updated;
    writeJson(FILES.devices, map);
    await addLog(userId, 'DEVICE_REGISTER', updated);
    return { db: 'file', device: updated };
  }

  async function saveCommunicationSession(userId, sessionData) {
    const payload = {
      userId,
      originalText: String(sessionData.originalText || ''),
      simplifiedText: String(sessionData.simplifiedText || ''),
      sourceLanguage: String(sessionData.sourceLanguage || 'auto'),
      outputLanguage: String(sessionData.outputLanguage || 'ml'),
      brailleSystem: String(sessionData.brailleSystem || 'bharati'),
      cellCount: Number(sessionData.cellCount || 0),
      transmittedToHardware: Boolean(sessionData.transmittedToHardware),
    };

    if (isDb()) {
      const doc = await CommunicationSession.create(payload);
      await addLog(userId, 'COMMUNICATION_SESSION', {
        sourceLanguage: payload.sourceLanguage,
        outputLanguage: payload.outputLanguage,
        cellCount: payload.cellCount,
        transmittedToHardware: payload.transmittedToHardware,
      });
      return { db: 'mongodb', session: doc.toObject() };
    }

    const list = readJson(FILES.sessions, []);
    const session = {
      id: `${Date.now()}`,
      ...payload,
      timestamp: new Date().toISOString(),
    };
    list.push(session);
    writeJson(FILES.sessions, list.slice(-200));
    await addLog(userId, 'COMMUNICATION_SESSION', {
      sourceLanguage: payload.sourceLanguage,
      outputLanguage: payload.outputLanguage,
      cellCount: payload.cellCount,
      transmittedToHardware: payload.transmittedToHardware,
    });
    return { db: 'file', session };
  }

  async function getCommunicationSessions(userId, limit = 25) {
    if (isDb()) {
      const sessions = await CommunicationSession.find({ userId }).sort({ timestamp: -1 }).limit(limit).lean();
      return { db: 'mongodb', sessions };
    }
    const sessions = readJson(FILES.sessions, [])
      .filter((s) => s.userId === userId)
      .slice(-limit)
      .reverse();
    return { db: 'file', sessions };
  }

  return {
    getProfile,
    saveProfile,
    addLog,
    getLogs,
    getLearningProgress,
    recordPracticeAttempt,
    markLessonCompleted,
    getDevice,
    registerDevice,
    saveCommunicationSession,
    getCommunicationSessions,
  };
}

module.exports = { createStorage };

