/**
 * Firebase Configuration & Initialization
 * File Location: TOUCH/frontend/src/firebase.js
 * 
 * Provides Firebase Auth services (Email/Password + Google Sign-In).
 * Config values are loaded from environment variables.
 */

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from 'firebase/auth';

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const isConfigured = Boolean(apiKey && !apiKey.includes('YOUR_FIREBASE_API_KEY') && !apiKey.includes('YOUR_'));

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789:web:123456'
};

let app = null;
let auth = null;
let googleProvider = null;

if (isConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
  } catch (e) {
    console.warn('[TOUCH Firebase] Firebase initialization skipped:', e.message);
  }
} else {
  console.log('[TOUCH Firebase] Unconfigured Firebase credentials in .env - Operating in Local Demo Mode');
}

export {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  isConfigured
};

export default app;
