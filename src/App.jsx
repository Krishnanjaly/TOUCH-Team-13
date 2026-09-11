import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Header';
import Navigation from './components/Navigation';

// Import All 20 Screens
import SplashScreen from './screens/SplashScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import UserSetupScreen from './screens/UserSetupScreen';
import HomeScreen from './screens/HomeScreen';
import GloveConnectionScreen from './screens/GloveConnectionScreen';
import CommunicationScreen from './screens/CommunicationScreen';
import LiveSpeechScreen from './screens/LiveSpeechScreen';
import MessageProcessingScreen from './screens/MessageProcessingScreen';
import BrailleOutputScreen from './screens/BrailleOutputScreen';
import FingerBrailleTrainingScreen from './screens/FingerBrailleTrainingScreen';
import PracticeModeScreen from './screens/PracticeModeScreen';
import PassiveLearningScreen from './screens/PassiveLearningScreen';
import FeedbackScreen from './screens/FeedbackScreen';
import LearningProgressScreen from './screens/LearningProgressScreen';
import LanguageSettingsScreen from './screens/LanguageSettingsScreen';
import BrailleSettingsScreen from './screens/BrailleSettingsScreen';
import DeviceSettingsScreen from './screens/DeviceSettingsScreen';
import ProfileScreen from './screens/ProfileScreen';
import HelpScreen from './screens/HelpScreen';
import AboutScreen from './screens/AboutScreen';

const MainContent = () => {
  const { currentScreen } = useApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'splash': return <SplashScreen />;
      case 'onboarding': return <OnboardingScreen />;
      case 'user_setup': return <UserSetupScreen />;
      case 'home': return <HomeScreen />;
      case 'glove_connection': return <GloveConnectionScreen />;
      case 'communication': return <CommunicationScreen />;
      case 'live_speech': return <LiveSpeechScreen />;
      case 'message_processing': return <MessageProcessingScreen />;
      case 'braille_output': return <BrailleOutputScreen />;
      case 'finger_braille_training': return <FingerBrailleTrainingScreen />;
      case 'practice_mode': return <PracticeModeScreen />;
      case 'passive_learning': return <PassiveLearningScreen />;
      case 'feedback': return <FeedbackScreen />;
      case 'learning_progress': return <LearningProgressScreen />;
      case 'language_settings': return <LanguageSettingsScreen />;
      case 'braille_settings': return <BrailleSettingsScreen />;
      case 'device_settings': return <DeviceSettingsScreen />;
      case 'profile': return <ProfileScreen />;
      case 'help': return <HelpScreen />;
      case 'about': return <AboutScreen />;
      default: return <HomeScreen />;
    }
  };

  const hideHeaderNav = ['splash'].includes(currentScreen);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 pb-20 sm:pb-8">
      {!hideHeaderNav && <Header onOpenMenu={() => setIsMenuOpen(true)} />}
      <Navigation isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-4 py-4">
        {renderScreen()}
      </main>

      {!hideHeaderNav && (
        <footer className="py-4 border-t border-slate-900 text-center text-xs text-slate-400 font-mono">
          TOUCH – Tactile Output Using Contextual Hand Braille • NodeMCU Wi-Fi System
        </footer>
      )}
    </div>
  );
};

const App = () => (
  <AppProvider>
    <MainContent />
  </AppProvider>
);

export default App;
