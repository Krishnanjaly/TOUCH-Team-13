import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import brailleService from '../services/BrailleService';
import { FINGER_MAPPING } from '../services/FingerBrailleService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import { Binary, Sliders, Check, Zap } from 'lucide-react';

const BrailleSettingsScreen = () => {
  const { userProfile, updateUserProfile } = useApp();

  const [system, setSystem] = useState(userProfile.brailleSystem || 'bharati');
  const [pulseDuration, setPulseDuration] = useState(1200); // ms
  const [tactileIntensity, setTactileIntensity] = useState('High');

  const handleSave = () => {
    updateUserProfile({ brailleSystem: system });
    brailleService.setBrailleSystem(system);
  };

  const samplePattern = [1, 0, 1, 1, 0, 0]; // Dot 1, 3, 4 (M)

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Binary className="w-6 h-6 text-purple-400" />
          <span>Braille & Tactile Settings</span>
        </h2>
        <p className="text-xs text-slate-400">
          Configure Braille encoding standard, vibration timing, and finger mapping.
        </p>
      </div>

      {/* Braille Standard Selection */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          1. Braille Encoding Standard
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'bharati', label: 'Bharati Braille', desc: 'National Braille Code for Indian Languages (Hindi, Malayalam, Marathi, Tamil, etc.)' },
            { id: 'english', label: 'English Braille', desc: 'International Standard Grade 1 Braille Code' }
          ].map(item => (
            <button
              key={item.id}
              onClick={() => { setSystem(item.id); handleSave(); }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                system === item.id
                  ? 'bg-purple-950/80 border-purple-400 text-purple-200 ring-2 ring-purple-500/40 shadow-lg'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold text-slate-100">{item.label}</span>
                {system === item.id && <Check className="w-4 h-4 text-purple-400" />}
              </div>
              <p className="text-xs text-slate-400">{item.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Tactile Motor Pulse & Timing Controls */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>2. Vibration Motor Timing & Tactile Parameters</span>
        </h3>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Motor Vibration Pulse Duration</span>
              <span className="font-mono text-cyan-400">{pulseDuration} ms</span>
            </div>
            <input
              type="range"
              min={500}
              max={3000}
              step={100}
              value={pulseDuration}
              onChange={e => setPulseDuration(Number(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300">Tactile Motor Intensity</span>
            <div className="grid grid-cols-3 gap-2">
              {['Low', 'Medium', 'High'].map(int => (
                <button
                  key={int}
                  onClick={() => setTactileIntensity(int)}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    tactileIntensity === int
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {int}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reference Lookup Table */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          Finger Braille 6-Dot Motor Assignment Reference
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FINGER_MAPPING.map(m => (
            <div key={m.dot} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <span className="font-bold text-cyan-400">Dot {m.dot}</span>
              <span className="text-slate-200">{m.hand} Hand – {m.finger}</span>
              <span className="font-mono text-slate-500">{m.motor}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BrailleSettingsScreen;
