import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  RotateCcw, 
  Award, 
  Target,
  Sparkles
} from 'lucide-react';

const FeedbackScreen = () => {
  const { screenParams, lastPracticeResult, navigateTo } = useApp();

  const evalData = screenParams.evaluation || lastPracticeResult || {
    isFullyCorrect: true,
    accuracy: 100,
    generalFeedback: "Excellent! You formed the correct Finger Braille pattern.",
    fingerFeedback: [
      { dot: 1, hand: 'Left', finger: 'Index Finger', status: 'correct', message: 'Left Index Finger: Correct (Flexed)' },
      { dot: 2, hand: 'Left', finger: 'Middle Finger', status: 'correct', message: 'Left Middle Finger: Correct (Relaxed)' },
      { dot: 3, hand: 'Left', finger: 'Ring Finger', status: 'correct', message: 'Left Ring Finger: Correct (Relaxed)' },
      { dot: 4, hand: 'Right', finger: 'Index Finger', status: 'correct', message: 'Right Index Finger: Correct (Relaxed)' },
      { dot: 5, hand: 'Right', finger: 'Middle Finger', status: 'correct', message: 'Right Middle Finger: Correct (Relaxed)' },
      { dot: 6, hand: 'Right', finger: 'Ring Finger', status: 'correct', message: 'Right Ring Finger: Correct (Relaxed)' }
    ]
  };

  const targetChar = screenParams.targetChar || 'A';

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          <span>Finger Braille Practice Feedback & Result</span>
        </h2>
        <p className="text-xs text-slate-400">
          Detailed diagnostic evaluation for deafblind user, trainer, or caregiver.
        </p>
      </div>

      {/* Main Score Banner */}
      <div className={`p-6 rounded-3xl border shadow-2xl space-y-4 text-center ${
        evalData.isFullyCorrect 
          ? 'bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 border-emerald-500/60' 
          : 'bg-gradient-to-br from-rose-950 via-slate-900 to-slate-950 border-rose-500/60'
      }`}>
        <div className="inline-flex p-3 rounded-2xl bg-slate-950 border border-slate-800">
          {evalData.isFullyCorrect ? (
            <Award className="w-10 h-10 text-emerald-400" />
          ) : (
            <XCircle className="w-10 h-10 text-rose-400" />
          )}
        </div>

        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Target Character: <span className="text-slate-100 text-lg font-black">{targetChar}</span>
          </span>
          <h3 className="text-3xl font-black text-slate-100">
            {evalData.isFullyCorrect ? 'Perfect Pattern!' : 'Keep Practicing'}
          </h3>
          <p className="text-sm font-semibold text-slate-300 max-w-md mx-auto">
            {evalData.generalFeedback}
          </p>
        </div>

        <div className="pt-2 inline-block px-6 py-2 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-2xl font-black text-cyan-300">
          Accuracy Score: {evalData.accuracy}%
        </div>
      </div>

      {/* Detailed Finger Diagnostic Breakdown Table */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Anatomical Finger Position Diagnostic Breakdown
        </h4>

        <div className="space-y-2">
          {evalData.fingerFeedback?.map(item => (
            <div
              key={item.dot}
              className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
                item.status === 'correct'
                  ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-800/60 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {item.status === 'correct' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>Dot {item.dot}: {item.hand} Hand – {item.finger}</span>
              </div>
              <span className="font-semibold">{item.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => navigateTo('practice_mode')}
          className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Practise Again</span>
        </button>

        <button
          onClick={() => navigateTo('learning_progress')}
          className="flex-1 py-3.5 px-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>View Progress Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default FeedbackScreen;
