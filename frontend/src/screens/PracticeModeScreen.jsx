import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import brailleService from '../services/BrailleService';
import nodeMCUService from '../services/NodeMCUService';
import FingerHandMap from '../components/FingerHandMap';
import { 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  ArrowRight, 
  Sparkles,
  Zap,
  RotateCcw
} from 'lucide-react';

const PracticeModeScreen = () => {
  const { screenParams, recordPracticeResult, navigateTo } = useApp();

  const targetChar = screenParams.targetChar || 'A';
  const targetDots = screenParams.targetDots || [1];

  // Expected 6-dot boolean pattern
  const expectedPattern = [false, false, false, false, false, false];
  targetDots.forEach(d => { if (d >= 1 && d <= 6) expectedPattern[d - 1] = true; });

  // User simulated flex input pattern (booleans or 0..1 floats)
  const [userPattern, setUserPattern] = useState([false, false, false, false, false, false]);
  const [evaluation, setEvaluation] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const handleFingerToggle = (dotIdx) => {
    setUserPattern(prev => {
      const updated = [...prev];
      updated[dotIdx] = !updated[dotIdx];
      return updated;
    });
  };

  const handleSimulateFlexSensorsFromNodeMCU = () => {
    // Simulates reading flex sensor input from NodeMCU glove
    const flexValues = nodeMCUService.simulateFlexInput(expectedPattern);
    setUserPattern(expectedPattern);
  };

  const handleEvaluate = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      const evalRes = fingerBrailleService.evaluatePattern(targetDots, userPattern);
      setEvaluation(evalRes);
      recordPracticeResult({
        character: targetChar,
        accuracy: evalRes.accuracy,
        isFullyCorrect: evalRes.isFullyCorrect
      });
      setIsEvaluating(false);
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-purple-400" />
          <span>Finger Braille Practice Mode</span>
        </h2>
        <p className="text-xs text-slate-400">
          Interactive finger position practice • NodeMCU Flex sensor pattern recognition
        </p>
      </div>

      {/* Target Character Prompt */}
      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-xl flex items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950 border border-purple-800 px-2.5 py-1 rounded-full">
            Target Character
          </span>
          <div className="text-4xl font-black text-slate-100 mt-1">
            {targetChar}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Expected Active Dots: <span className="font-mono text-purple-300 font-bold">{targetDots.join(', ')}</span>
          </p>
        </div>

        <button
          onClick={handleSimulateFlexSensorsFromNodeMCU}
          className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-4 h-4 text-cyan-400" />
          <span>Simulate NodeMCU Flex Capture</span>
        </button>
      </div>

      {/* Interactive Finger Pattern Inputs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
          <span>FORM FINGER POSITION (TAP FINGERS OR USE FLEX SENSORS)</span>
          <span className="text-slate-500 font-mono">Interactive Mode</span>
        </div>
        <FingerHandMap 
          activePattern={userPattern} 
          interactive={true} 
          onFingerToggle={handleFingerToggle} 
        />
      </div>

      {/* Evaluation Action */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleEvaluate}
          disabled={isEvaluating}
          className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-extrabold text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          {isEvaluating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
          <span>COMPARE & EVALUATE FINGER POSITION</span>
        </button>

        <button
          onClick={() => setUserPattern([false, false, false, false, false, false])}
          className="py-4 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Pattern</span>
        </button>
      </div>

      {/* Evaluation Result Box */}
      {evaluation && (
        <div className={`p-5 rounded-3xl border shadow-2xl space-y-3 transition-all ${
          evaluation.isFullyCorrect 
            ? 'bg-emerald-950/80 border-emerald-500 text-emerald-100' 
            : 'bg-rose-950/80 border-rose-500 text-rose-100'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {evaluation.isFullyCorrect ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              ) : (
                <XCircle className="w-8 h-8 text-rose-400" />
              )}
              <div>
                <h3 className="text-lg font-black">
                  {evaluation.isFullyCorrect ? '✓ Correct Pattern Formed!' : '✗ Pattern Incorrect'}
                </h3>
                <p className="text-xs opacity-90">{evaluation.generalFeedback}</p>
              </div>
            </div>
            <div className="text-right font-mono text-2xl font-black">
              {evaluation.accuracy}%
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => navigateTo('feedback', { evaluation, targetChar })}
              className="py-2.5 px-5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <span>View Detailed Diagnostic Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeModeScreen;
