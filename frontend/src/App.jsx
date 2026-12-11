import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import Navigation from './components/Navigation';

// Import All Screens
import LandingPage from './screens/LandingPage';
import LoginScreen from './screens/LoginScreen';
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
  const { currentScreen, navigateTo } = useApp();
  const { isAuthenticated, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Authentication Guard: Only logged-in users can access dashboard & app features
  useEffect(() => {
    const publicScreens = ['landing', 'login', 'splash', 'onboarding', 'user_setup'];
    if (!loading && !isAuthenticated && !publicScreens.includes(currentScreen)) {
      navigateTo('landing');
    }
  }, [isAuthenticated, currentScreen, loading]);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'landing': return <LandingPage />;
      case 'login': return <LoginScreen />;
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
      default: return <LandingPage />;
    }
  };

  const hideHeaderNav = ['landing', 'login', 'splash', 'onboarding', 'user_setup'].includes(currentScreen) || !isAuthenticated;

  // Show loading screen while Firebase auth state is being determined
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/30 shadow-2xl mx-auto">
            <div className="grid grid-cols-2 gap-1.5">
              {[1,2,3,4,5,6].map(dot => (
                <div
                  key={dot}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    [1,2,4].includes(dot)
                      ? 'bg-cyan-400 shadow-md shadow-cyan-400/50 animate-pulse'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
              TOUCH
            </h1>
            <p className="text-xs text-slate-500 mt-1">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 relative overflow-x-hidden">
      {/* Background Glows for App Aesthetics */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-cyan-500/5 blur-3xl rounded-full" />
        <div className="absolute bottom-0 right-10 w-[500px] h-[300px] bg-blue-600/5 blur-3xl rounded-full" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col w-full max-w-6xl mx-auto">
        {!hideHeaderNav && <Header onOpenMenu={() => setIsMenuOpen(true)} />}
        <Navigation isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} showDock={!hideHeaderNav} />

        <main className={`flex-1 w-full ${hideHeaderNav ? 'px-0 py-0' : 'px-2 sm:px-4 py-3 pb-24'}`}>
          {renderScreen()}
        </main>

        {!hideHeaderNav && currentScreen !== 'home' && (
          <footer className="py-3 border-t border-slate-900/80 text-center text-[11px] text-slate-500 font-mono pb-20 sm:pb-4">
            TOUCH – Tactile Output Using Contextual Hand Braille • ESP32 Wi-Fi App
          </footer>
        )}
      </div>
    </div>
  );
};

const App = () => (
  <AuthProvider>
    <AppProvider>
      <MainContent />
    </AppProvider>
  </AuthProvider>
);

export default App;
