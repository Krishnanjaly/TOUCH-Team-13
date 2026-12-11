import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import esp32Service from '../services/ESP32Service';
import languageService from '../services/LanguageService';
import brailleService from '../services/BrailleService';
import fingerBrailleService from '../services/FingerBrailleService';
import { apiFetch } from '../services/apiClient';
import {
  getBrailleSystemForLanguage,
  getInitialOutputLanguageState,
  isValidOutputLanguage,
  loadSavedOutputLanguage,
  saveOutputLanguage,
} from '../utils/outputLanguageStorage';

const AppContext = createContext();

function getDefaultProfile(user, preferredOutputLang) {
  const resolvedLang = isValidOutputLanguage(preferredOutputLang)
    ? preferredOutputLang
    : getInitialOutputLanguageState().outputLanguage;
  return {
    name: user?.displayName || 'TOUCH User',
    email: user?.email || '',
    preferredInputLang: 'auto',
    preferredOutputLang: resolvedLang,
    brailleSystem: getBrailleSystemForLanguage(resolvedLang),
    learningLevel: 'Beginner',
    vibrationDurationMs: 1200,
    characterPauseMs: 450,
    readingSpeedMultiplier: 1.0,
    tactileIntensity: 'High',
  };
}

function getDefaultLearningStats() {
  return {
    charactersLearned: 0,
    practiceSessions: 0,
    accuracy: 0,
    levelProgress: 0,
    masteredChars: [],
    completedLessons: [],
    recentAttempts: [],
  };
}

export const AppProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.uid || null;

  const [currentScreen, setCurrentScreen] = useState('landing');
  const [screenParams, setScreenParams] = useState({});
  const [demoMode, setDemoModeState] = useState(esp32Service.demoMode);
  const [backendStatus, setBackendStatus] = useState({ reachable: null, database: null, providers: null });

  const [outputLanguage, setOutputLanguageState] = useState(
    () => getInitialOutputLanguageState().outputLanguage
  );
  const [hasSavedOutputLanguage, setHasSavedOutputLanguage] = useState(
    () => getInitialOutputLanguageState().hasSavedOutputLanguage
  );
  const [userProfile, setUserProfile] = useState(() => getDefaultProfile(null));
  const [learningStats, setLearningStats] = useState(() => getDefaultLearningStats());

  const [deviceState, setDeviceState] = useState({
    connected: esp32Service.connected,
    demoMode: esp32Service.demoMode,
    ipAddress: esp32Service.ipAddress,
    signalStrength: esp32Service.signalStrength,
    batteryLevel: esp32Service.batteryLevel,
    irPersonDetected: esp32Service.irPersonDetected,
    irDistanceCm: esp32Service.irDistanceCm,
    motorsStatus: [...esp32Service.motorsStatus],
    flexSensors: [...esp32Service.flexSensors],
    rawFlexSensors: [...esp32Service.rawFlexSensors],
    mpu6050: { ...esp32Service.mpu6050 },
    lastError: null,
  });

  const [lastPracticeResult, setLastPracticeResult] = useState(null);
  const [communicationHistory, setCommunicationHistory] = useState([]);

  // Subscribe to ESP32 hardware/demo state
  useEffect(() => {
    const unsubscribe = esp32Service.subscribe((state) => {
      setDeviceState((prev) => ({ ...prev, ...state }));
    });
    return unsubscribe;
  }, []);

  // Probe backend health on startup
  useEffect(() => {
    apiFetch('/api/health', { method: 'GET' })
      .then((data) => {
        setBackendStatus({
          reachable: true,
          database: data.database,
          providers: data.providers,
        });
      })
      .catch(() => {
        setBackendStatus({ reachable: false, database: 'Unavailable', providers: null });
      });
  }, []);

  useEffect(() => {
    languageService.setOutputLanguage(outputLanguage);
    brailleService.setBrailleSystem(getBrailleSystemForLanguage(outputLanguage));
  }, [outputLanguage]);

  const applyProfileToServices = useCallback((profile) => {
    if (!profile) return;
    if (profile.preferredOutputLang) languageService.setOutputLanguage(profile.preferredOutputLang);
    if (profile.preferredInputLang) languageService.setInputLanguage(profile.preferredInputLang);
    if (profile.brailleSystem) brailleService.setBrailleSystem(profile.brailleSystem);
  }, []);

  // Load user-scoped profile, learning progress, device config & comm sessions when user changes
  useEffect(() => {
    const savedGlobalLang = loadSavedOutputLanguage();
    if (!isAuthenticated || !userId) {
      setUserProfile(getDefaultProfile(null, savedGlobalLang));
      setLearningStats(getDefaultLearningStats());
      setCommunicationHistory([]);
      return;
    }

    const profileKey = `touch_user_profile_${userId}`;
    const statsKey = `touch_learning_stats_${userId}`;

    // Load cached per-user state immediately, preserving global outputLanguage preference if set
    let initialProfile = getDefaultProfile(user, savedGlobalLang);
    try {
      const savedProfile = localStorage.getItem(profileKey);
      if (savedProfile) {
        initialProfile = { ...initialProfile, ...JSON.parse(savedProfile) };
      }
    } catch {
      // ignore
    }
    if (savedGlobalLang) {
      initialProfile.preferredOutputLang = savedGlobalLang;
      initialProfile.brailleSystem = getBrailleSystemForLanguage(savedGlobalLang);
    }
    setUserProfile(initialProfile);
    applyProfileToServices(initialProfile);

    try {
      const savedStats = localStorage.getItem(statsKey);
      if (savedStats) {
        setLearningStats({ ...getDefaultLearningStats(), ...JSON.parse(savedStats) });
      } else {
        setLearningStats(getDefaultLearningStats());
      }
    } catch {
      setLearningStats(getDefaultLearningStats());
    }

    // Hydrate authoritative data from backend API
    Promise.allSettled([
      apiFetch('/api/profile', { method: 'GET' }),
      apiFetch('/api/learning/progress', { method: 'GET' }),
      apiFetch('/api/device/status', { method: 'GET' }),
      apiFetch('/api/communication/sessions?limit=15', { method: 'GET' }),
    ]).then(([profRes, learnRes, devRes, sessRes]) => {
      if (profRes.status === 'fulfilled' && profRes.value?.profile) {
        const currentSavedGlobal = loadSavedOutputLanguage();
        const merged = {
          ...getDefaultProfile(user, currentSavedGlobal),
          ...profRes.value.profile,
          ...(currentSavedGlobal
            ? {
                preferredOutputLang: currentSavedGlobal,
                brailleSystem: getBrailleSystemForLanguage(currentSavedGlobal),
              }
            : {}),
          name:
            profRes.value.profile.name && profRes.value.profile.name !== 'TOUCH User'
              ? profRes.value.profile.name
              : initialProfile.name,
        };
        setUserProfile(merged);
        applyProfileToServices(merged);
        if (!currentSavedGlobal && isValidOutputLanguage(merged.preferredOutputLang)) {
          setOutputLanguageState(merged.preferredOutputLang);
        }
        try {
          localStorage.setItem(profileKey, JSON.stringify(merged));
        } catch {
          // ignore
        }
      }

      if (learnRes.status === 'fulfilled' && learnRes.value?.progress) {
        const nextStats = { ...getDefaultLearningStats(), ...learnRes.value.progress };
        setLearningStats(nextStats);
        try {
          localStorage.setItem(statsKey, JSON.stringify(nextStats));
        } catch {
          // ignore
        }
      }

      if (devRes.status === 'fulfilled' && devRes.value?.device) {
        const dev = devRes.value.device;
        if (dev.ipAddress) esp32Service.setIpAddress(dev.ipAddress);
        if (Array.isArray(dev.sensorMapping)) fingerBrailleService.setSensorMapping(dev.sensorMapping);
        if (dev.flexCalibration) fingerBrailleService.setCalibration(dev.flexCalibration);
      }

      if (sessRes.status === 'fulfilled' && Array.isArray(sessRes.value?.sessions)) {
        setCommunicationHistory(sessRes.value.sessions);
      }
    });
  }, [isAuthenticated, userId, user, applyProfileToServices]);

  const navigateTo = (screenName, params = {}) => {
    setCurrentScreen(screenName);
    setScreenParams(params);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleDemoMode = (enabled) => {
    setDemoModeState(enabled);
    esp32Service.setDemoMode(enabled);
  };

  const updateUserProfile = async (newProfile) => {
    const nextLang = newProfile?.preferredOutputLang;
    if (isValidOutputLanguage(nextLang)) {
      saveOutputLanguage(nextLang);
      setOutputLanguageState(nextLang);
      setHasSavedOutputLanguage(true);
    }

    const updated = {
      ...userProfile,
      ...newProfile,
      ...(isValidOutputLanguage(nextLang) && newProfile.brailleSystem === undefined
        ? { brailleSystem: getBrailleSystemForLanguage(nextLang) }
        : {}),
    };
    setUserProfile(updated);
    applyProfileToServices(updated);

    if (userId) {
      try {
        localStorage.setItem(`touch_user_profile_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save profile to localStorage', e);
      }
    }

    if (!isAuthenticated) {
      return { success: true, localOnly: true };
    }

    try {
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        body: JSON.stringify(updated),
      });
      return { success: true, data: res };
    } catch (err) {
      console.warn('[TOUCH Profile] Backend unreachable; saved locally:', err.message);
      return { success: false, localOnly: true, error: err.message };
    }
  };

  const setOutputLanguage = useCallback(
    async (lang) => {
      if (!isValidOutputLanguage(lang)) return { success: false, error: 'Unsupported language' };
      saveOutputLanguage(lang);
      setOutputLanguageState(lang);
      setHasSavedOutputLanguage(true);
      return updateUserProfile({
        preferredOutputLang: lang,
        brailleSystem: getBrailleSystemForLanguage(lang),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userProfile, userId, isAuthenticated]
  );

  const recordPracticeResult = async (result) => {
    setLastPracticeResult(result);

    // Optimistic local update
    setLearningStats((prev) => {
      const nextSessions = (prev.practiceSessions || 0) + 1;
      const acc = Math.max(0, Math.min(100, Number(result.accuracy) || 0));
      const newAccuracy = Math.round(((prev.accuracy || 0) * (prev.practiceSessions || 0) + acc) / nextSessions);
      const mastered = new Set(prev.masteredChars || []);
      if (result.isFullyCorrect && result.character) mastered.add(String(result.character));
      const masteredChars = Array.from(mastered);
      const completed = new Set(prev.completedLessons || []);
      if (result.lessonId) completed.add(String(result.lessonId));
      else if (result.isFullyCorrect && result.character) completed.add(String(result.character));

      const updated = {
        ...prev,
        charactersLearned: masteredChars.length,
        practiceSessions: nextSessions,
        accuracy: newAccuracy,
        levelProgress: Math.min(100, Math.round((masteredChars.length / 36) * 100)),
        masteredChars,
        completedLessons: Array.from(completed),
      };
      if (userId) {
        try {
          localStorage.setItem(`touch_learning_stats_${userId}`, JSON.stringify(updated));
        } catch {
          // ignore
        }
      }
      return updated;
    });

    try {
      const data = await apiFetch('/api/learning/practice', {
        method: 'POST',
        body: JSON.stringify(result),
      });
      if (data?.progress) {
        setLearningStats((prev) => ({ ...prev, ...data.progress }));
        if (userId) {
          localStorage.setItem(`touch_learning_stats_${userId}`, JSON.stringify(data.progress));
        }
      }
    } catch (err) {
      console.warn('[TOUCH Learning] Practice saved locally; backend sync failed:', err.message);
    }
  };

  const markLessonCompleted = async ({ lessonId, character }) => {
    try {
      const data = await apiFetch('/api/learning/lesson-complete', {
        method: 'POST',
        body: JSON.stringify({ lessonId, character }),
      });
      if (data?.progress) {
        setLearningStats((prev) => ({ ...prev, ...data.progress }));
        if (userId) {
          localStorage.setItem(`touch_learning_stats_${userId}`, JSON.stringify(data.progress));
        }
      }
    } catch (err) {
      console.warn('[TOUCH Learning] Lesson completion sync failed:', err.message);
    }
  };

  const registerDevice = async (devicePayload) => {
    try {
      const res = await apiFetch('/api/device/register', {
        method: 'POST',
        body: JSON.stringify(devicePayload),
      });
      return { success: true, device: res.device };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const saveCommunicationSession = async (sessionPayload) => {
    try {
      const res = await apiFetch('/api/communication/sessions', {
        method: 'POST',
        body: JSON.stringify(sessionPayload),
      });
      if (res?.session) {
        setCommunicationHistory((prev) => [res.session, ...prev].slice(0, 15));
      }
      return { success: true, session: res.session };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        screenParams,
        navigateTo,
        demoMode,
        toggleDemoMode,
        outputLanguage,
        hasSavedOutputLanguage,
        setOutputLanguage,
        userProfile,
        updateUserProfile,
        learningStats,
        recordPracticeResult,
        markLessonCompleted,
        deviceState,
        registerDevice,
        lastPracticeResult,
        communicationHistory,
        saveCommunicationSession,
        backendStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export default AppContext;
