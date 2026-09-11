import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import brailleService from '../services/BrailleService';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import nodeMCUService from '../services/NodeMCUService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import FingerHandMap from '../components/FingerHandMap';
import { LanguageBadge } from '../components/StatusBadge';
import { 
  Binary, 
  Send, 
  CheckCircle2, 
  Radio, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles,
  Zap,
  Globe
} from 'lucide-react';

const BrailleOutputScreen = () => {
  const { screenParams, userProfile, navigateTo } = useApp();

  const textToEncode = screenParams.text || "Tomorrow's exam postponed";
  const [selectedSystem, setSelectedSystem] = useState(userProfile.brailleSystem || 'bharati');

  const brailleItems = brailleService.textToBraillePatterns(textToEncode, selectedSystem);
  const [currentCharIdx, setCurrentCharIdx] = useState(0);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [transmissionStatus, setTransmissionStatus] = useState(null);

  const activeItem = brailleItems[currentCharIdx] || {
    char: 'T',
    pattern: [0, 1, 1, 1, 1, 0],
    activeDots: [2, 3, 4, 5],
    unicode: '⠞'
  };

  const handleSendToGlove = async () => {
    setIsTransmitting(true);
    setTransmissionStatus('Transmitting pattern to NodeMCU over Wi-Fi...');
    
    const res = await nodeMCUService.sendBraillePattern(activeItem.pattern, 1500);

    setTimeout(() => {
      setIsTransmitting(false);
      setTransmissionStatus(
        res.success 
          ? `Pattern for "${activeItem.char}" successfully delivered to 6 vibration motors!` 
          : 'Transmission failed. Check NodeMCU Wi-Fi status.'
      );
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Binary className="w-6 h-6 text-cyan-400" />
          <span>Braille Output & Finger Braille Mapping</span>
        </h2>
        <p className="text-xs text-slate-400">
          Translates processed text into 6-dot Braille & maps directly to 6 finger vibration motors.
        </p>
      </div>

      {/* Language & Braille Selection Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-3">
          <LanguageBadge label={userProfile.preferredOutputLang.toUpperCase()} code={userProfile.preferredOutputLang} type="Output" />

          <div className="flex items-center gap-1.5 text-xs">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-bold text-slate-300">System:</span>
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => setSelectedSystem('bharati')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  selectedSystem === 'bharati' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400'
                }`}
              >
                Bharati Braille
              </button>
              <button
                onClick={() => setSelectedSystem('english')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  selectedSystem === 'english' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400'
                }`}
              >
                English Braille
              </button>
            </div>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-400">
          Processed Message Length: {textToEncode.length} chars
        </div>
      </div>

      {/* Character Selector Slider */}
      <div className="bg-slate-950 border border-slate-800 p-4 rounded-3xl shadow-xl flex items-center justify-between gap-4">
        <button
          onClick={() => setCurrentCharIdx(prev => Math.max(0, prev - 1))}
          disabled={currentCharIdx === 0}
          className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <span className="text-3xl font-black text-slate-100">{activeItem.char}</span>
            <span className="text-2xl text-cyan-400 font-mono">{activeItem.unicode}</span>
          </div>
          <span className="text-xs text-slate-400 font-mono mt-1">
            Character {currentCharIdx + 1} of {brailleItems.length}
          </span>
        </div>

        <button
          onClick={() => setCurrentCharIdx(prev => Math.min(brailleItems.length - 1, prev + 1))}
          disabled={currentCharIdx === brailleItems.length - 1}
          className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Grid: 6-Dot Display & Anatomical Finger Map */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 6-Dot Cell */}
        <div className="flex flex-col items-center justify-center p-4 bg-slate-900/60 border border-slate-800 rounded-3xl shadow-xl">
          <BrailleDotDisplay pattern={activeItem.pattern} size="large" />
        </div>

        {/* Anatomical Hand Mapping */}
        <div className="md:col-span-2">
          <FingerHandMap activePattern={activeItem.pattern} />
        </div>
      </div>

      {/* Primary Transmission CTA Button */}
      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-2xl space-y-4">
        <button
          onClick={handleSendToGlove}
          disabled={isTransmitting}
          className={`w-full py-4 px-8 rounded-2xl font-extrabold text-base shadow-2xl flex items-center justify-center gap-3 transition-all cursor-pointer ${
            isTransmitting
              ? 'bg-slate-800 text-slate-400 border border-slate-700'
              : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 shadow-cyan-950'
          }`}
        >
          {isTransmitting ? (
            <>
              <Zap className="w-5 h-5 animate-bounce text-cyan-400" />
              <span>TRANSMITTING TO GLOVE...</span>
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              <span>SEND PATTERN FOR "{activeItem.char}" TO GLOVE</span>
            </>
          )}
        </button>

        {transmissionStatus && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-cyan-300 text-center flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{transmissionStatus}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrailleOutputScreen;
