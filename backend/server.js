/**
 * TOUCH Backend API Server with MongoDB & Mongoose Integration
 * File Location: TOUCH/backend/server.js
 * 
 * Provides profile logging, session analytics, and MongoDB data persistence.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dns = require('dns');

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
app.use(express.json());

// --- MONGODB CONNECTION ---
let isMongoConnected = false;

mongoose.connect(MONGODB_URI)
  .then(() => {
    isMongoConnected = true;
    console.log(`[MongoDB] Connected successfully to ${MONGODB_URI}`);
  })
  .catch(err => {
    isMongoConnected = false;
    console.warn(`[MongoDB Warning] Could not connect to MongoDB (${err.message}). Using JSON file fallback.`);
  });

// --- MONGOOSE SCHEMAS ---
const userProfileSchema = new mongoose.Schema({
  name: { type: String, default: 'Alex Rivera' },
  preferredInputLang: { type: String, default: 'auto' },
  preferredOutputLang: { type: String, default: 'ml' },
  brailleSystem: { type: String, default: 'bharati' },
  learningLevel: { type: String, default: 'Beginner' },
  updatedAt: { type: Date, default: Date.now }
});

const sessionLogSchema = new mongoose.Schema({
  event: { type: String, required: true },
  details: { type: Object, default: {} },
  timestamp: { type: Date, default: Date.now }
});

const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const SessionLog = mongoose.model('SessionLog', sessionLogSchema);

// --- FALLBACK JSON FILE HELPER ---
const DATA_DIR = path.join(__dirname, 'data');
const PROFILE_FILE = path.join(DATA_DIR, 'user_profile.json');
const LOGS_FILE = path.join(DATA_DIR, 'session_logs.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const readJson = (filePath, defaultVal = {}) => {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err.message);
  }
  return defaultVal;
};

const writeJson = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err.message);
    return false;
  }
};

// --- API ENDPOINTS ---

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TOUCH Backend Service',
    database: isMongoConnected ? 'MongoDB Connected' : 'JSON File Storage (Fallback)',
    timestamp: new Date().toISOString()
  });
});

// GET User Profile
app.get('/api/profile', async (req, res) => {
  if (isMongoConnected) {
    try {
      let profile = await UserProfile.findOne().sort({ updatedAt: -1 });
      if (!profile) {
        profile = await UserProfile.create({
          name: 'Alex Rivera',
          preferredInputLang: 'auto',
          preferredOutputLang: 'ml',
          brailleSystem: 'bharati',
          learningLevel: 'Beginner'
        });
      }
      return res.json({ success: true, db: 'mongodb', profile });
    } catch (err) {
      console.error('[MongoDB Error] Profile fetch failed, falling back:', err.message);
    }
  }

  // Fallback to JSON file
  const profile = readJson(PROFILE_FILE, {
    name: 'Alex Rivera',
    preferredInputLang: 'auto',
    preferredOutputLang: 'ml',
    brailleSystem: 'bharati',
    learningLevel: 'Beginner',
    updatedAt: new Date().toISOString()
  });
  res.json({ success: true, db: 'file', profile });
});

// POST Save / Update User Profile
app.post('/api/profile', async (req, res) => {
  const newProfileData = req.body;

  if (isMongoConnected) {
    try {
      // Upsert profile in MongoDB
      const updatedProfile = await UserProfile.findOneAndUpdate(
        {},
        { ...newProfileData, updatedAt: new Date() },
        { new: true, upsert: true }
      );

      // Log event in MongoDB
      await SessionLog.create({
        event: 'PROFILE_UPDATE',
        details: updatedProfile
      });

      console.log(`[MongoDB] User profile updated: ${updatedProfile.name}`);
      return res.json({ success: true, db: 'mongodb', message: 'Profile updated in MongoDB', profile: updatedProfile });
    } catch (err) {
      console.error('[MongoDB Error] Profile save failed, falling back:', err.message);
    }
  }

  // Fallback to JSON file
  const updatedProfile = {
    ...newProfileData,
    updatedAt: new Date().toISOString()
  };
  writeJson(PROFILE_FILE, updatedProfile);

  const logs = readJson(LOGS_FILE, []);
  logs.push({
    event: 'PROFILE_UPDATE',
    timestamp: new Date().toISOString(),
    details: updatedProfile
  });
  writeJson(LOGS_FILE, logs);

  console.log(`[TOUCH Backend File] User profile updated: ${updatedProfile.name}`);
  res.json({ success: true, db: 'file', message: 'Profile updated in local file storage', profile: updatedProfile });
});

// GET Session Logs
app.get('/api/logs', async (req, res) => {
  if (isMongoConnected) {
    try {
      const logs = await SessionLog.find().sort({ timestamp: -1 }).limit(100);
      return res.json({ success: true, db: 'mongodb', count: logs.length, logs });
    } catch (err) {
      console.error('[MongoDB Error] Logs fetch failed:', err.message);
    }
  }

  const logs = readJson(LOGS_FILE, []);
  res.json({ success: true, db: 'file', count: logs.length, logs });
});

// POST Log Activity
app.post('/api/logs', async (req, res) => {
  const { event, details } = req.body;

  if (isMongoConnected) {
    try {
      const logEntry = await SessionLog.create({ event: event || 'GENERAL_ACTIVITY', details: details || {} });
      return res.json({ success: true, db: 'mongodb', entry: logEntry });
    } catch (err) {
      console.error('[MongoDB Error] Log save failed:', err.message);
    }
  }

  const logs = readJson(LOGS_FILE, []);
  const entry = {
    id: Date.now(),
    event: event || 'GENERAL_ACTIVITY',
    details: details || {},
    timestamp: new Date().toISOString()
  };
  logs.push(entry);
  writeJson(LOGS_FILE, logs);

  res.json({ success: true, db: 'file', entry });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`🚀 TOUCH Backend Server running on http://localhost:${PORT}`);
  console.log(`🗄️  MongoDB Status: ${isMongoConnected ? 'Connected' : 'Connecting / Fallback Mode'}`);
  console.log(`====================================================`);
});
