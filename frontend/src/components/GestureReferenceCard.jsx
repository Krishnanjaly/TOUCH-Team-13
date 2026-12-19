import React from 'react';
import { Hand, Image as ImageIcon } from 'lucide-react';
import { FINGER_MAPPING } from '../services/FingerBrailleService';

/**
 * GestureReferenceCard
 *
 * Renders the character's supplied reference hand gesture image when present,
 * or a clearly labelled placeholder area showing TOUCH's Finger Braille dots
 * (never substitutes ASL or unrelated sign-language hand charts).
 */
const GestureReferenceCard = ({
  targetChar = 'A',
  targetDots = [],
  gestureType = 'static',
  referenceAsset = null,
  verified = false,
  compact = false,
}) => {
  const activeNames = targetDots
    .map((d) => {
      const m = FINGER_MAPPING.find((f) => f.dot === d);
      return m ? `${m.hand} ${m.finger.replace(' Finger', '')}` : `Dot ${d}`;
    })
    .join(', ');

  return (
    <div
      className={`w-full rounded-2xl bg-slate-950 border border-slate-800 ${
        compact ? 'p-2.5 space-y-1.5' : 'p-3 space-y-2'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[9px] font-mono uppercase tracking-wider text-cyan-400">
          Gesture Reference
        </span>
        <span
          className={`text-[9px] font-mono px-1.5 py-0.5 rounded uppercase ${
            gestureType === 'dynamic'
              ? 'bg-purple-950 text-purple-300 border border-purple-700/60'
              : 'bg-cyan-950 text-cyan-300 border border-cyan-700/60'
          }`}
        >
          {gestureType}
        </span>
      </div>

      {referenceAsset ? (
        <div className="w-full h-24 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center">
          <img
            src={referenceAsset}
            alt={`TOUCH hand gesture reference for ${targetChar}`}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : (
        <div className="w-full py-2.5 px-2 rounded-xl bg-slate-900/80 border border-dashed border-slate-700 flex flex-col items-center justify-center text-center gap-1">
          <div className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-cyan-400">
            {compact ? <Hand className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
          </div>
          <div className="text-[10px] font-bold text-slate-200 leading-tight">
            Chart Asset Placeholder: &quot;{targetChar}&quot;
          </div>
          <div className="text-[9px] text-slate-400 leading-tight">
            {verified
              ? 'Sensor template verified (chart image pending)'
              : 'Reference image not bundled'}
          </div>
        </div>
      )}

      <div className="text-[10px] text-center text-slate-400 leading-tight truncate">
        {activeNames ? `Braille Dots: ${activeNames}` : `Character "${targetChar}"`}
      </div>
    </div>
  );
};

export default GestureReferenceCard;
