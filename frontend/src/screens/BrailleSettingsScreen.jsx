import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import brailleService from '../services/BrailleService';
import nodeMCUService from '../services/NodeMCUService';
import { FINGER_MAPPING } from '../services/FingerBrailleService';
import { Binary, Sliders, Check, Save } from 'lucide-react';

const BrailleSettingsScreen = () => {
  const { userProfile, updateUserProfile } = useApp();

  const [system, setSystem] = useState(userProfile.brailleSystem || 'bharati');
  const [pulseDuration, setPulseDuration] = useState(userProfile.vibrationDurationMs || 1200);
  const [characterPause, setCharacterPause] = useState(userProfile.characterPauseMs || 450);
  const [readingSpeed, setReadingSpeed] = useState(userProfile.readingSpeedMultiplier || 1.0);
  const [tactileIntensity, setTactileIntensity] = useState(userProfile.tactileIntensity || 'High');
  const [savedBanner, setSavedBanner] = useState(null);

  useEffect(() => {
    setSystem(userProfile.brailleSystem || 'bharati');
    setPulseDuration(userProfile.vibrationDurationMs || 1200);
    setCharacterPause(userProfile.characterPauseMs || 450);
    setReadingSpeed(userProfile.readingSpeedMultiplier || 1.0);
    setTactileIntensity(userProfile.tactileIntensity || 'High');
  }, [userProfile]);

  const handleSave = async (overrides = {}) => {
    const payload = {
      brailleSystem: overrides.brailleSystem ?? system,
      vibrationDurationMs: overrides.vibrationDurationMs ?? pulseDuration,
      characterPauseMs: overrides.characterPauseMs ?? characterPause,
      readingSpeedMultiplier: overrides.readingSpeedMultiplier ?? readingSpeed,
      tactileIntensity: overrides.tactileIntensity ?? tactileIntensity,
    };

    brailleService.setBrailleSystem(payload.brailleSystem);
    await updateUserProfile(payload);
    await nodeMCUService.updateDeviceConfig({
      defaultDurationMs: payload.vibrationDurationMs,
      intensity: payload.tactileIntensity,
    });

    setSavedBanner('Braille & tactile settings saved and applied to playback & glove configuration.');
    setTimeout(() => setSavedBanner(null), 3000);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Binary className="w-6 h-6 text-purple-400" />
          <span>Braille & Tactile Settings</span>
        </h2>
        <p className="text-xs text-slate-400">
          Configure Braille encoding standard, vibration timing, character pause, reading speed, and tactile intensity.
        </p>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          1. Braille Encoding Standard
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'bharati', label: 'Bharati Braille', desc: 'National Braille Code for Indian Languages (Hindi & Malayalam + English digits/ASCII)' },
            { id: 'english', label: 'English Braille', desc: 'International Standard Grade 1 Braille Code' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSystem(item.id);
                handleSave({ brailleSystem: item.id });
              }}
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

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-5">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>2. Vibration Motor Timing & Reading Speed</span>
        </h3>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Motor Vibration Pulse Duration</span>
              <span className="font-mono text-cyan-400">{pulseDuration} ms</span>
            </div>
            <input
              type="range"
              aria-label="Motor vibration pulse duration"
              min={300}
              max={3000}
              step={100}
              value={pulseDuration}
              onChange={(e) => setPulseDuration(Number(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Pause Between Characters</span>
              <span className="font-mono text-cyan-400">{characterPause} ms</span>
            </div>
            <input
              type="range"
              aria-label="Pause between characters"
              min={150}
              max={2000}
              step={50}
              value={characterPause}
              onChange={(e) => setCharacterPause(Number(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Tactile Reading Speed Multiplier</span>
              <span className="font-mono text-cyan-400">{readingSpeed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              aria-label="Tactile reading speed multiplier"
              min={0.5}
              max={2.0}
              step={0.1}
              value={readingSpeed}
              onChange={(e) => setReadingSpeed(Number(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">
              Tactile Motor Intensity (PWM Duty Cycle when supported by driver)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {['Low', 'Medium', 'High'].map((int) => (
                <button
                  key={int}
                  type="button"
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

        <button
          type="button"
          onClick={() => handleSave()}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Tactile Settings</span>
        </button>

        {savedBanner && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs font-semibold text-center">
            ✓ {savedBanner}
          </div>
        )}
      </div>

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          Finger Braille 6-Dot Motor Assignment Reference
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FINGER_MAPPING.map((m) => (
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
