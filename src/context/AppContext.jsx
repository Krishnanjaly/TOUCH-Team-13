import React, { createContext, useContext, useState, useEffect } from 'react';
import nodeMCUService from '../services/NodeMCUService';
import languageService from '../services/LanguageService';
import brailleService from '../services/BrailleService';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState('splash');
  const [screenParams, setScreenParams] = useState({});
  const [demoMode, setDemoModeState] = useState(true);
  
  const [userProfile, setUserProfile] = useState({
    name: 'Alex Rivera',
    preferredInputLang: 'auto',
    preferredOutputLang: 'ml',
    brailleSystem: 'bharati',
    learningLevel: 'Beginner'
  });

  const [learningStats, setLearningStats] = useState({
    charactersLearned: 16,
    practiceSessions: 32,
    accuracy: 94,
    levelProgress: 80,
    masteredChars: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'क', 'म', 'ന', 'പ']
  });

  const [deviceState, setDeviceState] = useState({
    connected: true,
    ipAddress: '192.168.4.1',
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
      if (newProfile.preferredOutputLang) {
        languageService.setOutputLanguage(newProfile.preferredOutputLang);
      }
      if (newProfile.preferredInputLang) {
        languageService.setInputLanguage(newProfile.preferredInputLang);
      }
      if (newProfile.brailleSystem) {
        brailleService.setBrailleSystem(newProfile.brailleSystem);
      }
      return updated;
    });
  };

  const recordPracticeResult = (result) => {
    setLastPracticeResult(result);
    setLearningStats(prev => {
      const newAccuracy = Math.round((prev.accuracy * prev.practiceSessions + result.accuracy) / (prev.practiceSessions + 1));
      return {
        ...prev,
        practiceSessions: prev.practiceSessions + 1,
        accuracy: newAccuracy
      };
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
