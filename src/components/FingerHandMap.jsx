import React from 'react';
import { FINGER_MAPPING } from '../services/FingerBrailleService';

/**
 * FingerHandMap Component
 * 
 * Anatomical 6-finger mapping visualization for deafblind Finger Braille tactile output.
 * Left Hand: Dot 1 (Index), Dot 2 (Middle), Dot 3 (Ring)
 * Right Hand: Dot 4 (Index), Dot 5 (Middle), Dot 6 (Ring)
 */
const FingerHandMap = ({ activePattern = [0,0,0,0,0,0], flexSensors = null, interactive = false, onFingerToggle }) => {
  const leftHand = [
    FINGER_MAPPING.find(f => f.dot === 1), // Index
    FINGER_MAPPING.find(f => f.dot === 2), // Middle
    FINGER_MAPPING.find(f => f.dot === 3), // Ring
  ];

  const rightHand = [
    FINGER_MAPPING.find(f => f.dot === 4), // Index
    FINGER_MAPPING.find(f => f.dot === 5), // Middle
    FINGER_MAPPING.find(f => f.dot === 6), // Ring
  ];

  const renderFingerCard = (mapping) => {
    const dotIndex = mapping.dot - 1;
    const isActive = Boolean(activePattern[dotIndex]);
    const flexVal = flexSensors ? flexSensors[dotIndex] : null;

    return (
      <button
        key={`finger-${mapping.dot}`}
        type="button"
        disabled={!interactive}
        onClick={() => interactive && onFingerToggle && onFingerToggle(dotIndex)}
        className={`p-3 rounded-xl border transition-all duration-300 flex flex-col items-center justify-between text-left relative overflow-hidden ${
          isActive
            ? 'bg-blue-950/80 border-cyan-400 text-cyan-200 ring-2 ring-cyan-400/40 shadow-lg shadow-cyan-900/30'
            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
        } ${interactive ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
      >
        {/* Vibration Pulse animation when active */}
        {isActive && (
          <div className="absolute inset-0 bg-cyan-500/10 animate-pulse pointer-events-none" />
        )}
        <div className="flex items-center justify-between w-full mb-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Dot {mapping.dot}
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
            isActive ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-500'
          }`}>
            {isActive ? 'VIBRATING' : 'IDLE'}
          </span>
        </div>

        <div className="text-sm font-semibold text-slate-100 mt-1">
          {mapping.finger}
        </div>
        <div className="text-[11px] text-slate-400 mt-0.5">
          {mapping.motor}
        </div>

        {flexVal !== null && (
          <div className="w-full mt-2">
            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
              <span>Flex Sensor</span>
              <span>{Math.round(flexVal * 100)}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${flexVal >= 0.5 ? 'bg-cyan-400' : 'bg-slate-600'}`}
                style={{ width: `${Math.min(100, Math.max(0, flexVal * 100))}%` }}
              />
            </div>
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div>
          <h4 className="text-sm font-bold text-slate-200 tracking-wide">
            TOUCH Glove Finger Braille Mapping
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            6 Vibration Motors & Flex Sensor Assignment
          </p>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-1 rounded-full">
          NodeMCU Wi-Fi
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Hand */}
        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              Left Hand Glove
            </span>
            <span className="text-[11px] text-slate-500 font-mono">Dots 1, 2, 3</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {leftHand.map(renderFingerCard)}
          </div>
        </div>

        {/* Right Hand */}
        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-pink-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-400" />
              Right Hand Glove
            </span>
            <span className="text-[11px] text-slate-500 font-mono">Dots 4, 5, 6</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {rightHand.map(renderFingerCard)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FingerHandMap;
