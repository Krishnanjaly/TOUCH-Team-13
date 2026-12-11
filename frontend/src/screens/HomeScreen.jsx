import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import esp32Service from '../services/ESP32Service';
import { SUPPORTED_OUTPUT_LANGUAGES } from '../services/LanguageService';
import {
  Mic,
  BookOpen,
  Cpu,
  Clock,
  Wifi,
  WifiOff,
  Globe,
  RefreshCw,
  ChevronRight,
  Check,
  AlertCircle,
} from 'lucide-react';

const HomeScreen = () => {
  const {
    outputLanguage,
    hasSavedOutputLanguage,
    setOutputLanguage,
    deviceState,
    demoMode,
    registerDevice,
    navigateTo,
    communicationHistory,
  } = useApp();

  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState(null);

  const selectedOutputLang = outputLanguage;

  const handleConnectGlove = async () => {
    setIsConnecting(true);
    setConnectError(null);
    const res = await esp32Service.connect();
    setIsConnecting(false);
    if (!res.success) {
      setConnectError(res.error || 'Could not reach ESP32 glove.');
    }
    await registerDevice({
      ipAddress: deviceState.ipAddress,
      mode: demoMode ? 'demo' : 'hardware',
      connected: Boolean(res.success),
    });
  };

  const handleSelectOutputLanguage = async (langCode) => {
    await setOutputLanguage(langCode);
  };

  const FEATURE_CARDS = [
    {
      id: 'communication',
      title: 'Speak to Glove',
      subtitle: 'Voice to Braille',
      icon: Mic,
      cardClass:
        'from-cyan-950/90 via-slate-900 to-slate-950 border-cyan-500/40 hover:border-cyan-400',
      iconWrapClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      titleHoverClass: 'group-hover:text-cyan-300',
    },
    {
      id: 'finger_braille_training',
      title: 'Training Mode',
      subtitle: 'Learn & Practice',
      icon: BookOpen,
      cardClass:
        'from-blue-950/90 via-slate-900 to-slate-950 border-blue-500/40 hover:border-blue-400',
      iconWrapClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      titleHoverClass: 'group-hover:text-blue-300',
    },
    {
      id: 'glove_connection',
      title: 'Connect Glove',
      subtitle: 'ESP32 Wi-Fi Setup',
      icon: Cpu,
      cardClass:
        'from-emerald-950/90 via-slate-900 to-slate-950 border-emerald-500/40 hover:border-emerald-400',
      iconWrapClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      titleHoverClass: 'group-hover:text-emerald-300',
    },
    {
      id: 'learning_progress',
      title: 'History',
      subtitle: `${communicationHistory?.length || 0} Recent Logs`,
      icon: Clock,
      cardClass:
        'from-purple-950/90 via-slate-900 to-slate-950 border-purple-500/40 hover:border-purple-400',
      iconWrapClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      titleHoverClass: 'group-hover:text-purple-300',
    },
  ];

  // Reorder selector cleanly as English, Hindi, Malayalam
  const orderedLanguages = ['en', 'hi', 'ml']
    .map((code) => SUPPORTED_OUTPUT_LANGUAGES.find((l) => l.code === code))
    .filter(Boolean);

  return (
    <div className="w-full max-w-md mx-auto px-3 py-2 space-y-4">
      {/* 2. Welcome Section */}
      <section className="px-1 pt-1 space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 leading-snug">
          Hello,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
            Welcome to TOUCH!
          </span>
        </h1>
        <p className="text-xs text-slate-400 font-medium">
          Communication beyond words.
        </p>
      </section>

      {/* 3. Smart Glove Status Card */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                deviceState.connected
                  ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-400'
                  : 'bg-rose-950/80 border-rose-700/60 text-rose-400'
              }`}
            >
              {deviceState.connected ? (
                <Wifi className="w-5 h-5" />
              ) : (
                <WifiOff className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-100 truncate">
                  Smart Glove
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    demoMode
                      ? 'bg-amber-950/70 border-amber-700/60 text-amber-300'
                      : 'bg-cyan-950/70 border-cyan-700/60 text-cyan-300'
                  }`}
                >
                  {demoMode ? 'Demo' : 'ESP32'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    deviceState.connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                  }`}
                />
                <span
                  className={`font-semibold truncate ${
                    deviceState.connected ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {deviceState.connected
                    ? `Connected • ${deviceState.ipAddress}`
                    : `Disconnected • ${deviceState.ipAddress}`}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConnectGlove}
            disabled={isConnecting}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isConnecting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>{deviceState.connected ? 'Reconnect' : 'Connect'}</span>
          </button>
        </div>

        {(deviceState.batteryLevel !== null && deviceState.batteryLevel !== undefined) || connectError ? (
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            {connectError ? (
              <span className="text-rose-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{connectError}</span>
              </span>
            ) : (
              <span className="font-mono">
                Signal: {deviceState.signalStrength ?? 'N/A'} dBm • Battery: {deviceState.batteryLevel}%
              </span>
            )}
            <button
              type="button"
              onClick={() => navigateTo('glove_connection')}
              className="text-cyan-400 font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              <span>Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}
      </section>

      {/* 4. Four Feature Cards in a 2-Column Grid */}
      <section className="grid grid-cols-2 gap-3">
        {FEATURE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => navigateTo(card.id)}
              className={`p-4 rounded-3xl bg-gradient-to-br ${card.cardClass} border text-left transition-all duration-200 active:scale-[0.97] group cursor-pointer flex flex-col justify-between min-h-[128px] shadow-lg`}
            >
              <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${card.iconWrapClass}`}>
                <Icon className="w-5 h-5" />
              </div>

              <div className="mt-3">
                <h2 className={`text-sm font-bold text-slate-100 transition-colors ${card.titleHoverClass}`}>
                  {card.title}
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {card.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* 5. Output Language Selector */}
      <section className="rounded-3xl bg-slate-900/70 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Output Language
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {hasSavedOutputLanguage
              ? selectedOutputLang === 'en'
                ? 'English Braille'
                : 'Bharati Braille'
              : 'Select preferred language'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {orderedLanguages.map((lang) => {
            const isSelected = hasSavedOutputLanguage && selectedOutputLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelectOutputLanguage(lang.code)}
                className={`py-2.5 px-2 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                  isSelected
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/40 shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-bold">
                  <span>{lang.name}</span>
                  {isSelected && <Check className="w-3 h-3 text-cyan-400" />}
                </div>
                <span className="text-[10px] text-slate-400">{lang.nativeName}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default HomeScreen;
