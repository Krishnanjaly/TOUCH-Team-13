/**
 * AuthContext.jsx
 * File Location: TOUCH/frontend/src/context/AuthContext.jsx
 *
 * Firebase Authentication state management with explicit Local Demo Auth fallback
 * when Firebase credentials are not configured in .env.
 * Never silently reports cloud authentication when running in Local Demo mode.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  isConfigured as firebaseConfigured,
} from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { setActiveAuthUser } from '../services/apiClient';

const AuthContext = createContext();
const LOCAL_AUTH_KEY = 'touch_local_auth_user';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const clearError = () => setAuthError(null);

  const syncUser = (nextUser) => {
    setUser(nextUser);
    setActiveAuthUser(nextUser);
  };

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      try {
        const saved = localStorage.getItem(LOCAL_AUTH_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          syncUser(parsed);
        }
      } catch {
        // ignore parse errors
      }
      setLoading(false);
      return;
    }

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          syncUser(firebaseUser);
        } else {
          // Allow explicit guest session if user chose Guest mode
          try {
            const savedGuest = localStorage.getItem(LOCAL_AUTH_KEY);
            if (savedGuest) {
              syncUser(JSON.parse(savedGuest));
            } else {
              syncUser(null);
            }
          } catch {
            syncUser(null);
          }
        }
        setLoading(false);
      });
    } catch (e) {
      console.warn('[TOUCH Auth] Firebase listener error:', e);
      setLoading(false);
    }

    const timer = setTimeout(() => setLoading(false), 1500);
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const createLocalUser = (email, displayName, isGuest = false) => {
    const cleanId = email ? email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest_user';
    const localUser = {
      uid: isGuest ? 'local_guest_user' : `local_${cleanId}`,
      email: email || 'guest@touch.app',
      displayName: displayName || (isGuest ? 'Guest Demo User' : email.split('@')[0]),
      isLocal: true,
      isGuest,
    };
    try {
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(localUser));
    } catch {
      // ignore storage quota errors
    }
    return localUser;
  };

  const login = async (email, password) => {
    clearError();
    if (!firebaseConfigured || !auth) {
      const localUser = createLocalUser(email);
      syncUser(localUser);
      return { success: true, user: localUser, mode: 'local-demo' };
    }

    try {
      localStorage.removeItem(LOCAL_AUTH_KEY);
      const result = await signInWithEmailAndPassword(auth, email, password);
      syncUser(result.user);
      return { success: true, user: result.user, mode: 'firebase' };
    } catch (err) {
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const signup = async (email, password, displayName) => {
    clearError();
    if (!firebaseConfigured || !auth) {
      const localUser = createLocalUser(email, displayName);
      syncUser(localUser);
      return { success: true, user: localUser, mode: 'local-demo' };
    }

    try {
      localStorage.removeItem(LOCAL_AUTH_KEY);
      const result = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) {
        await updateProfile(result.user, { displayName });
      }
      syncUser(result.user);
      return { success: true, user: result.user, mode: 'firebase' };
    } catch (err) {
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const loginWithGoogle = async () => {
    clearError();
    if (!firebaseConfigured || !auth || !googleProvider) {
      const msg = 'Firebase Google Authentication is not configured in frontend/.env. Use Email/Password or Guest Demo access, or add your Firebase config.';
      setAuthError(msg);
      return { success: false, error: msg };
    }

    try {
      localStorage.removeItem(LOCAL_AUTH_KEY);
      const result = await signInWithPopup(auth, googleProvider);
      syncUser(result.user);
      return { success: true, user: result.user, mode: 'firebase' };
    } catch (err) {
      const message = getFirebaseErrorMessage(err.code);
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const loginAsGuest = async () => {
    clearError();
    const guestUser = createLocalUser('guest@touch.app', 'Guest Demo User', true);
    syncUser(guestUser);
    return { success: true, user: guestUser, mode: 'local-demo' };
  };

  const logout = async () => {
    try {
      localStorage.removeItem(LOCAL_AUTH_KEY);
      if (auth && firebaseConfigured) {
        await signOut(auth);
      }
    } catch (err) {
      console.warn('[TOUCH Auth] Sign out notice:', err.message);
    } finally {
      syncUser(null);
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
        loginAsGuest,
        logout,
        isFirebaseConfigured: firebaseConfigured,
        authMode: firebaseConfigured && !user?.isLocal ? 'firebase' : 'local-demo',
        isAuthenticated: Boolean(user),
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
      login: async () => ({ success: false }),
      signup: async () => ({ success: false }),
      loginWithGoogle: async () => ({ success: false }),
      loginAsGuest: async () => ({ success: false }),
      logout: async () => ({ success: true }),
      isFirebaseConfigured: false,
      authMode: 'local-demo',
      isAuthenticated: false,
    };
  }
  return context;
};

export default AuthContext;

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
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'Firebase API key is invalid. Check frontend/.env configuration.';
    default:
      return 'Authentication failed. Please try again.';
  }
}
