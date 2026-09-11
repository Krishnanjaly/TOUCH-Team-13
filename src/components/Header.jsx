import React from 'react';
import { useApp } from '../context/AppContext';
import { ConnectionStatusBadge } from './StatusBadge';
import { Sparkles, Menu, ArrowLeft, Shield, SlidersHorizontal, User } from 'lucide-react';

const Header = ({ onOpenMenu }) => {
  const { currentScreen, navigateTo, deviceState, demoMode, toggleDemoMode, userProfile } = useApp();

  const isMainScreen = ['home', 'splash', 'onboarding'].includes(currentScreen);

  const screenTitles = {
    splash: 'Splash Screen',
    onboarding: 'Onboarding',
    user_setup: 'User Setup',
    home: 'TOUCH Dashboard',
    glove_connection: 'Glove NodeMCU Connection',
    communication: 'TOUCH Communication',
    live_speech: 'Live Speech Capture',
    message_processing: 'AI Message Processing',
    braille_output: 'Braille Output',
    finger_braille_training: 'Finger Braille Training',
    practice_mode: 'Practice Mode',
    passive_learning: 'Passive Learning Mode',
    feedback: 'Practice Feedback',
    learning_progress: 'Learning Progress',
    language_settings: 'Language Settings',
    braille_settings: 'Braille Settings',
    device_settings: 'NodeMCU Device Settings',
    profile: 'User Profile',
    help: 'How To Use TOUCH',
    about: 'About TOUCH System'
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3 shadow-xl">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        {/* Left Side: Back or Logo */}
        <div className="flex items-center gap-3">
          {!isMainScreen ? (
            <button
              onClick={() => navigateTo('home')}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer flex items-center gap-1 text-sm font-semibold"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          ) : (
            <button
              onClick={onOpenMenu}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 text-lg">
                TOUCH
              </span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 border border-slate-800 px-1.5 py-0.5 rounded font-mono hidden sm:inline">
                Hand Braille
              </span>
            </div>
            <span className="text-xs text-slate-400 font-medium truncate max-w-[180px] sm:max-w-xs">
              {screenTitles[currentScreen] || 'TOUCH Assistive System'}
            </span>
          </div>
        </div>

        {/* Right Side: Glove Status & Demo Mode Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ConnectionStatusBadge 
            connected={deviceState.connected}
            ipAddress={deviceState.ipAddress}
            demoMode={demoMode}
          />

          <button
            onClick={() => toggleDemoMode(!demoMode)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
              demoMode
                ? 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle Demo Mode (Simulates hardware NodeMCU)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{demoMode ? 'Demo Mode ON' : 'Hardware Mode'}</span>
          </button>

          <button
            onClick={() => navigateTo('profile')}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            title="Profile"
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
