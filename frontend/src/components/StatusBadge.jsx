import React from 'react';
import { Wifi, WifiOff, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export const ConnectionStatusBadge = ({ connected, ipAddress, demoMode }) => {
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
      connected
        ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300 shadow-sm shadow-emerald-950'
        : 'bg-rose-950/80 border-rose-700/60 text-rose-300 shadow-sm shadow-rose-950'
    }`}>
      {connected ? (
        <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
      ) : (
        <WifiOff className="w-3.5 h-3.5 text-rose-400" />
      )}
      <span>
        {connected ? 'TOUCH Glove Connected' : 'TOUCH Glove Disconnected'}
      </span>
      {demoMode && (
        <span className="ml-1 text-[10px] bg-emerald-900/90 text-emerald-200 px-1.5 py-0.5 rounded font-mono">
          Demo
        </span>
      )}
    </div>
  );
};

export const LanguageBadge = ({ label, code, type = 'Input' }) => {
  const flags = {
    en: '🇬🇧',
    hi: '🇮🇳',
    ml: '🌴',
    auto: '✨'
  };

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800/90 border border-slate-700 text-slate-200">
      <span className="text-slate-400 text-[10px] uppercase">{type}:</span>
      <span>{flags[code] || '🌐'}</span>
      <span className="font-semibold">{label}</span>
    </div>
  );
};

export default ConnectionStatusBadge;
