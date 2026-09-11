import React from 'react';
import { FINGER_MAPPING } from '../services/FingerBrailleService';

/**
 * BrailleDotDisplay Component
 * 
 * Renders an accessible 6-dot Braille cell.
 *  Dot 1  |  Dot 4
 *  Dot 2  |  Dot 5
 *  Dot 3  |  Dot 6
 */
const BrailleDotDisplay = ({ pattern = [0,0,0,0,0,0], interactive = false, onDotClick, size = 'medium' }) => {
  // pattern: array of 6 booleans or 0/1
  const dotsOrder = [
    { num: 1, row: 1, col: 1 },
    { num: 4, row: 1, col: 2 },
    { num: 2, row: 2, col: 1 },
    { num: 5, row: 2, col: 2 },
    { num: 3, row: 3, col: 1 },
    { num: 6, row: 3, col: 2 },
  ];

  const sizeClasses = {
    small: 'w-24 p-3 gap-2',
    medium: 'w-40 p-4 gap-3',
    large: 'w-56 p-6 gap-4'
  };

  const dotSizeClasses = {
    small: 'w-6 h-6 text-xs',
    medium: 'w-10 h-10 text-sm font-semibold',
    large: 'w-14 h-14 text-base font-bold'
  };

  return (
    <div className={`bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-xl backdrop-blur-md flex flex-col items-center ${sizeClasses[size]}`}>
      <div className="text-xs uppercase tracking-wider text-slate-400 font-medium mb-1">
        6-Dot Braille Grid
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        {dotsOrder.map(({ num }) => {
          const isActive = Boolean(pattern[num - 1]);
          const mapping = FINGER_MAPPING.find(f => f.dot === num);

          return (
            <button
              key={`dot-${num}`}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onDotClick && onDotClick(num - 1)}
              title={`${mapping?.hand} ${mapping?.finger} (Dot ${num})`}
              className={`rounded-full transition-all duration-300 flex items-center justify-center shadow-lg ${dotSizeClasses[size]} ${
                isActive
                  ? 'bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-cyan-500/50 scale-105 ring-4 ring-cyan-400/30'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 hover:border-slate-500'
              } ${interactive ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
            >
              {num}
            </button>
          );
        })}
      </div>
      <div className="mt-2 text-xs text-slate-400 font-mono text-center">
        Active Dots: {pattern.map((v, i) => v ? i + 1 : null).filter(Boolean).join(', ') || 'None'}
      </div>
    </div>
  );
};

export default BrailleDotDisplay;
