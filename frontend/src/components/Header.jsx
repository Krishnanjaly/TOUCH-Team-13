import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ConnectionStatusBadge } from './StatusBadge';
import { Sparkles, Menu, ArrowLeft, Bell, User } from 'lucide-react';

const Header = ({ onOpenMenu }) => {
  const {
    currentScreen,
    navigateTo,
    deviceState,
    demoMode,
    toggleDemoMode,
    communicationHistory,
    backendStatus,
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);

  const isMainScreen = ['home', 'splash', 'onboarding'].includes(currentScreen);

  const screenTitles = {
    splash: 'Splash Screen',
    onboarding: 'Onboarding',
    user_setup: 'User Setup',
    home: 'TOUCH Dashboard',
    glove_connection: 'Glove ESP32 Connection',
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
    device_settings: 'ESP32 Device Settings',
    profile: 'User Profile',
    help: 'How To Use TOUCH',
    about: 'About TOUCH System',
  };

  // Compact mobile app header for the Dashboard ('home')
  if (currentScreen === 'home') {
    const alertCount = (!deviceState.connected ? 1 : 0) + (deviceState.lastError ? 1 : 0);

    return (
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/70 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2 relative">
          {/* Left: Menu + Compact TOUCH Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMenu}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer"
              aria-label="Open Navigation Menu"
              title="Menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/30 grid grid-cols-2 gap-1 p-1.5 shadow-md">
                {[1, 2, 3, 4, 5, 6].map((dot) => (
                  <div
                    key={dot}
                    className={`w-1.5 h-1.5 rounded-full ${
                      [1, 2, 4].includes(dot) ? 'bg-cyan-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <span className="font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 text-lg">
                TOUCH
              </span>
            </div>
          </div>

          {/* Right: Notification & Profile Icons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNotifications((prev) => !prev)}
              className="relative p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              aria-label="Profile"
              title="Profile"
            >
              <User className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Real-Status Notification Popover */}
          {showNotifications && (
            <div className="absolute right-0 top-12 w-72 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-3.5 space-y-2.5 z-50 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200">System Status</span>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Glove:</span>
                  <span className={deviceState.connected ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                    {deviceState.connected ? 'Connected' : 'Disconnected'} ({demoMode ? 'Demo' : 'ESP32'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Backend:</span>
                  <span className="font-mono text-cyan-300">
                    {backendStatus?.reachable ? 'Online' : 'Offline / Local'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Saved Sessions:</span>
                  <span className="font-mono">{communicationHistory?.length || 0}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3 shadow-xl">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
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
            title="Toggle Demo Mode (Simulates hardware ESP32)"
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
