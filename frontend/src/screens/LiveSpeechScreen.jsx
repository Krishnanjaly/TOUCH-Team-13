import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import speechService from '../services/SpeechService';
import { 
  Mic, 
  Play, 
  Pause, 
  Square, 
  Trash2, 
  Sparkles, 
  Volume2, 
  ShieldCheck, 
  ArrowRight 
} from 'lucide-react';
import { LanguageBadge } from '../components/StatusBadge';

const LiveSpeechScreen = () => {
  const { userProfile, navigateTo } = useApp();

  const [isCapturing, setIsCapturing] = useState(false);
  const [transcript, setTranscript] = useState(
    "Due to heavy rainfall expected tomorrow, the college examination scheduled for tomorrow morning has been postponed."
  );
  const [speakerBadge, setSpeakerBadge] = useState("Dominant speech selected");
  const [noiseBadge, setNoiseBadge] = useState("Background noise reduced (-18dB)");
  const [selectedLang, setSelectedLang] = useState(userProfile.preferredInputLang || 'auto');

  const handleStart = async () => {
    setIsCapturing(true);
    await speechService.startListening(selectedLang === 'auto' ? 'en' : selectedLang, (data) => {
      setTranscript(data.text);
      if (data.dominantSpeaker) setSpeakerBadge(data.dominantSpeaker);
      if (data.noiseReduction) setNoiseBadge(data.noiseReduction);
    });
    setIsCapturing(false);
  };

  const handlePause = () => {
    speechService.stopListening();
    setIsCapturing(false);
  };

  const handleClear = () => {
    speechService.stopListening();
    setIsCapturing(false);
    setTranscript("");
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Mic className="w-6 h-6 text-cyan-400" />
          <span>Live Speech Capture Screen</span>
        </h2>
        <p className="text-xs text-slate-400">
          Automatic Speech Recognition & Multiperson Selection Engine
        </p>
      </div>

      {/* Status & Indicators Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Input Language:</span>
          <LanguageBadge label={selectedLang.toUpperCase()} code={selectedLang} type="Active" />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-semibold flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            {speakerBadge}
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-950/80 border border-blue-800 text-blue-300 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            {noiseBadge}
          </span>
        </div>
      </div>

      {/* Transcript Box */}
      <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl shadow-2xl space-y-3 relative overflow-hidden">
        {isCapturing && (
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 animate-pulse" />
        )}
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>RECOGNIZED SPEECH TRANSCRIPT STREAM</span>
          <span>{isCapturing ? '● LIVE CAPTURING' : 'READY'}</span>
        </div>

        <div className="min-h-[140px] p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-100 text-base leading-relaxed font-medium">
          {transcript || <span className="text-slate-500 italic">Press START to simulate real-time speech capture...</span>}
        </div>
      </div>

      {/* Action Controls: Start, Pause, Stop, Clear */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleStart}
          disabled={isCapturing}
          className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isCapturing ? 'Capturing...' : 'Start Capture'}</span>
        </button>

        <button
          onClick={handlePause}
          disabled={!isCapturing}
          className="py-3.5 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Pause className="w-4 h-4" />
          <span>Pause</span>
        </button>

        <button
          onClick={handlePause}
          className="py-3.5 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Square className="w-4 h-4" />
          <span>Stop</span>
        </button>

        <button
          onClick={handleClear}
          className="py-3.5 px-5 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear</span>
        </button>
      </div>

      {/* Next Step CTA */}
      <div className="pt-2 flex justify-end">
        <button
          onClick={() => navigateTo('message_processing', { rawText: transcript })}
          className="py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-xl flex items-center gap-2 transition-all cursor-pointer"
        >
          <span>Send Transcript to AI Simplification</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default LiveSpeechScreen;
