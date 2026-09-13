import React from 'react';
import { useApp } from '../context/AppContext';
import { HelpCircle, CheckCircle2, Radio, BookOpen, Wifi, Sparkles } from 'lucide-react';
import { FINGER_MAPPING } from '../services/FingerBrailleService';

const HelpScreen = () => {
  const { navigateTo } = useApp();

  const STEPS = [
    "Wear the TOUCH glove on the user's hand.",
    "Turn on the TOUCH glove power switch.",
    "Connect the mobile application to the NodeMCU Wi-Fi network.",
    "Select your preferred input speech and output Braille languages.",
    "Press 'START COMMUNICATION' on the dashboard.",
    "The glove's IR sensor automatically detects a nearby person.",
    "The microphone captures speech automatically.",
    "Speech is converted into text using speech recognition.",
    "AI (Llama 3 / Gemini) simplifies the message while preserving vital meaning.",
    "The text is encoded into English or Bharati 6-dot Braille.",
    "Braille dots are mapped to the 6 fingers (Left & Right hands).",
    "The pattern is transmitted over Wi-Fi to the NodeMCU controller.",
    "Six vibration motors activate to deliver the message through tactile touch."
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-cyan-400" />
            <span>How To Use TOUCH – System User Guide</span>
          </h2>
          <p className="text-xs text-slate-400">
            Step-by-step operational instructions for deafblind users, caregivers, and trainers.
          </p>
        </div>
        <button
          onClick={() => navigateTo('onboarding')}
          className="px-4 py-2.5 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 hover:text-white hover:bg-cyan-900/80 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Replay Tutorial</span>
        </button>
      </div>

      {/* 13-Step Workflow Section */}
      <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-3">
          13-Step Complete Operational Workflow
        </h3>

        <div className="space-y-3">
          {STEPS.map((stepText, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 flex items-start gap-3 text-xs">
              <span className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="text-slate-200 leading-relaxed font-medium">{stepText}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Finger Braille Basics Reference */}
      <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-3">
          Finger Braille Fundamentals
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Finger Braille maps the standard 6-dot Braille matrix directly to 6 fingers on both hands. In the TOUCH system, 6 precision micro vibration motors mounted on the glove pulse against the fingers:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FINGER_MAPPING.map(f => (
            <div key={f.dot} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <span className="font-bold text-cyan-400">Dot {f.dot}</span>
              <span className="text-slate-200 font-semibold">{f.hand} Hand – {f.finger}</span>
              <span className="text-slate-500 font-mono">{f.motor}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HelpScreen;
