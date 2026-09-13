import React, { createContext, useContext, useState, useEffect } from 'react';
import nodeMCUService from '../services/NodeMCUService';
import languageService from '../services/LanguageService';
import brailleService from '../services/BrailleService';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState('landing');
  const [screenParams, setScreenParams] = useState({});
  const [demoMode, setDemoModeState] = useState(true);
  
  // Initialize profile from localStorage or defaults
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('touch_user_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read user profile from localStorage', e);
    }
    return {
      name: 'Alex Rivera',
      preferredInputLang: 'auto',
      preferredOutputLang: 'ml',
      brailleSystem: 'bharati',
      learningLevel: 'Beginner'
    };
  });

  // Initialize learning stats from localStorage or defaults
  const [learningStats, setLearningStats] = useState(() => {
    try {
      const saved = localStorage.getItem('touch_learning_stats');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read learning stats from localStorage', e);
    }
    return {
      charactersLearned: 16,
      practiceSessions: 32,
      accuracy: 94,
      levelProgress: 80,
      masteredChars: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'क', 'म', 'ന', 'പ']
    };
  });

  const [deviceState, setDeviceState] = useState({
    connected: true,
    ipAddress: import.meta.env.VITE_NODEMCU_DEFAULT_IP || '192.168.4.1',
    signalStrength: -42,
    batteryLevel: 88,
    irPersonDetected: true,
    motorsStatus: [false, false, false, false, false, false],
    flexSensors: [0.1, 0.05, 0.08, 0.12, 0.07, 0.09]
  });

  const [lastPracticeResult, setLastPracticeResult] = useState(null);

  // Subscribe to NodeMCU Service state
  useEffect(() => {
    const unsubscribe = nodeMCUService.subscribe((state) => {
      setDeviceState(prevState => ({ ...prevState, ...state }));
    });
    return unsubscribe;
  }, []);

  const navigateTo = (screenName, params = {}) => {
    setCurrentScreen(screenName);
    setScreenParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDemoMode = (enabled) => {
    setDemoModeState(enabled);
    nodeMCUService.setDemoMode(enabled);
  };

  const updateUserProfile = (newProfile) => {
    setUserProfile(prev => {
      const updated = { ...prev, ...newProfile };
      
      // Save locally
      try {
        localStorage.setItem('touch_user_profile', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save profile to localStorage', e);
      }

      // Update service states
      if (newProfile.preferredOutputLang) {
        languageService.setOutputLanguage(newProfile.preferredOutputLang);
      }
      if (newProfile.preferredInputLang) {
        languageService.setInputLanguage(newProfile.preferredInputLang);
      }
      if (newProfile.brailleSystem) {
        brailleService.setBrailleSystem(newProfile.brailleSystem);
      }

      // Log / Sync with Backend API (Dynamically uses laptop IP when accessed from phone)
      const hostname = window.location.hostname || 'localhost';
      const apiUrl = import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('localhost')
        ? import.meta.env.VITE_API_URL
        : `http://${hostname}:5000`;

      fetch(`${apiUrl}/api/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      })
        .then(res => res.json())
        .then(data => {
          console.log('[TOUCH Profile Log] Profile saved to MongoDB Atlas:', data);
        })
        .catch(err => {
          console.log('[TOUCH Profile Log] Backend unreachable - Profile saved locally in phone storage:', err.message);
        });

      return updated;
    });
  };

  const recordPracticeResult = (result) => {
    setLastPracticeResult(result);
    setLearningStats(prev => {
      const newAccuracy = Math.round((prev.accuracy * prev.practiceSessions + result.accuracy) / (prev.practiceSessions + 1));
      const updated = {
        ...prev,
        practiceSessions: prev.practiceSessions + 1,
        accuracy: newAccuracy
      };
      try {
        localStorage.setItem('touch_learning_stats', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save stats to localStorage', e);
      }
      return updated;
    });
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        screenParams,
        navigateTo,
        demoMode,
        toggleDemoMode,
        userProfile,
        updateUserProfile,
        learningStats,
        recordPracticeResult,
        deviceState,
        lastPracticeResult
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export default AppContext;
