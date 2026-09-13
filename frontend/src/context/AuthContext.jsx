/**
 * AuthContext.jsx
 * File Location: TOUCH/frontend/src/context/AuthContext.jsx
 * 
 * Firebase Authentication state management.
 * Provides user state, login/signup/logout methods, and persistent auth via onAuthStateChanged.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const clearError = () => setAuthError(null);

  // Listen for Firebase auth state changes (persists across refresh)
  useEffect(() => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDummy = !apiKey || apiKey.includes('YOUR_FIREBASE_API_KEY') || apiKey.includes('YOUR_') || !auth;

    if (isDummy) {
      setLoading(false);
      return;
    }

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        setUser(firebaseUser);
        setLoading(false);
      });
    } catch (e) {
      console.warn('[TOUCH Auth] Firebase listener error:', e);
      setLoading(false);
    }

    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const isFirebaseConfigured = () => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    return Boolean(auth && apiKey && !apiKey.includes('YOUR_FIREBASE_API_KEY') && !apiKey.includes('YOUR_'));
  };

  const createMockUser = (email, displayName) => {
    const cleanId = email ? email.replace(/[^a-zA-Z0-9]/g, '_') : 'demo_user';
    return {
      uid: `local_${cleanId}`,
      email: email || 'demo@touch.app',
      displayName: displayName || (email ? email.split('@')[0] : 'TOUCH User'),
      isLocal: true
    };
  };

  const login = async (email, password) => {
    clearError();
    if (!isFirebaseConfigured()) {
      console.log('[TOUCH Auth] Demo Mode: Logging in locally as Firebase credentials are unconfigured in .env');
      const mockUser = createMockUser(email);
      setUser(mockUser);
      return { success: true, user: mockUser };
    }

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: result.user };
    } catch (err) {
      if (err.code === 'auth/api-key-not-valid' || err.code === 'auth/invalid-api-key' || err.message?.includes('api-key')) {
        console.log('[TOUCH Auth] Firebase API key invalid. Falling back to local authentication mode.');
        const mockUser = createMockUser(email);
        setUser(mockUser);
        return { success: true, user: mockUser };
      }
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const signup = async (email, password, displayName) => {
    clearError();
    if (!isFirebaseConfigured()) {
      console.log('[TOUCH Auth] Demo Mode: Registering account locally as Firebase credentials are unconfigured in .env');
      const mockUser = createMockUser(email, displayName);
      setUser(mockUser);
      return { success: true, user: mockUser };
    }

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) {
        await updateProfile(result.user, { displayName });
      }
      return { success: true, user: result.user };
    } catch (err) {
      if (err.code === 'auth/api-key-not-valid' || err.code === 'auth/invalid-api-key' || err.message?.includes('api-key')) {
        console.log('[TOUCH Auth] Firebase API key invalid. Falling back to local registration mode.');
        const mockUser = createMockUser(email, displayName);
        setUser(mockUser);
        return { success: true, user: mockUser };
      }
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const loginWithGoogle = async () => {
    clearError();
    if (!isFirebaseConfigured()) {
      console.log('[TOUCH Auth] Demo Mode: Logging in with Google mock session.');
      const mockUser = createMockUser('google.user@touch.app', 'Google Demo User');
      setUser(mockUser);
      return { success: true, user: mockUser };
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      return { success: true, user: result.user };
    } catch (err) {
      if (err.code === 'auth/api-key-not-valid' || err.code === 'auth/invalid-api-key' || err.code === 'auth/popup-closed-by-user' || err.message?.includes('api-key')) {
        console.log('[TOUCH Auth] Falling back to Google local mock user.');
        const mockUser = createMockUser('google.user@touch.app', 'Google User');
        setUser(mockUser);
        return { success: true, user: mockUser };
      }
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
    } catch (err) {
      console.warn('[TOUCH Auth] Sign out notice:', err.message);
    } finally {
      setUser(null);
    }
    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        clearError,
        login,
        signup,
        loginWithGoogle,
        logout,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      loading: false,
      authError: null,
      clearError: () => {},
      login: async () => ({ success: true, user: { uid: 'local_guest' } }),
      signup: async () => ({ success: true, user: { uid: 'local_guest' } }),
      loginWithGoogle: async () => ({ success: true, user: { uid: 'local_guest' } }),
      logout: async () => ({ success: true }),
      isAuthenticated: false
    };
  }
  return context;
};
export default AuthContext;

// --- Friendly Firebase Error Messages ---
function getFirebaseErrorMessage(code) {
  switch (code) {
    case 'auth/user-not-found':
      return 'No account found with this email address.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return 'Authentication failed. Please try again.';
  }
}
