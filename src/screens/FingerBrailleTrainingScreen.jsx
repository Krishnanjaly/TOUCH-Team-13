import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ALPHABET_TRAINING_LESSONS, FINGER_MAPPING } from '../services/FingerBrailleService';
import brailleService from '../services/BrailleService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import { 
  GraduationCap, 
  BookOpen, 
  Layers, 
  BarChart3, 
  ChevronRight, 
  Sparkles,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

const FingerBrailleTrainingScreen = () => {
  const { navigateTo } = useApp();
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);

  const lesson = ALPHABET_TRAINING_LESSONS[selectedLessonIdx] || ALPHABET_TRAINING_LESSONS[0];
  const pattern = brailleService.getPatternForChar(lesson.char.split(' ')[0], 'bharati');

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-cyan-400" />
          <span>Finger Braille Training Module</span>
        </h2>
        <p className="text-xs text-slate-400">
          Learn, practice, observe tactile demonstrations, and track learning progress.
        </p>
      </div>

      {/* 4 Core Learning System Navigation Hub */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <button
          onClick={() => navigateTo('finger_braille_training')}
          className="p-4 rounded-2xl bg-cyan-950/80 border border-cyan-400 text-cyan-200 text-left shadow-lg cursor-pointer"
        >
          <GraduationCap className="w-6 h-6 text-cyan-400 mb-2" />
          <div className="text-sm font-bold">1. Learn Module</div>
          <div className="text-[11px] text-cyan-300/80 mt-0.5">Character-by-character guide</div>
        </button>

        <button
          onClick={() => navigateTo('practice_mode')}
          className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-purple-400 text-slate-300 text-left transition-all cursor-pointer"
        >
          <BookOpen className="w-6 h-6 text-purple-400 mb-2" />
          <div className="text-sm font-bold text-slate-100">2. Practice Mode</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Flex sensor detection</div>
        </button>

        <button
          onClick={() => navigateTo('passive_learning')}
          className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-blue-400 text-slate-300 text-left transition-all cursor-pointer"
        >
          <Layers className="w-6 h-6 text-blue-400 mb-2" />
          <div className="text-sm font-bold text-slate-100">3. Passive Mode</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Tactile demonstration</div>
        </button>

        <button
          onClick={() => navigateTo('learning_progress')}
          className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-400 text-slate-300 text-left transition-all cursor-pointer"
        >
          <BarChart3 className="w-6 h-6 text-emerald-400 mb-2" />
          <div className="text-sm font-bold text-slate-100">4. Progress</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Stats & Mastered grid</div>
        </button>
      </div>

      {/* Main Lesson View Card */}
      <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-4 gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950 border border-cyan-800 px-2.5 py-1 rounded-full">
              Lesson {selectedLessonIdx + 1} of {ALPHABET_TRAINING_LESSONS.length}
            </span>
            <h3 className="text-2xl font-black text-slate-100 mt-1">
              Character: <span className="text-cyan-400">{lesson.char}</span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedLessonIdx(prev => Math.max(0, prev - 1))}
              disabled={selectedLessonIdx === 0}
              className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer text-xs font-semibold"
            >
              Previous
            </button>
            <button
              onClick={() => setSelectedLessonIdx(prev => Math.min(ALPHABET_TRAINING_LESSONS.length - 1, prev + 1))}
              disabled={selectedLessonIdx === ALPHABET_TRAINING_LESSONS.length - 1}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold disabled:opacity-30 cursor-pointer text-xs"
            >
              Next Character
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Braille Pattern Display */}
          <div className="flex flex-col items-center justify-center p-6 bg-slate-950 border border-slate-800 rounded-2xl">
            <BrailleDotDisplay pattern={pattern} size="large" />
            <p className="text-xs text-slate-400 mt-4 text-center">
              Active Dots: <span className="font-mono text-cyan-400 font-bold">{lesson.dots.join(', ')}</span>
            </p>
          </div>

          {/* Finger Configuration Instruction Card */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                Finger Configuration Instruction
              </h4>
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-800/80 text-cyan-200 text-sm font-semibold">
                "{lesson.description}"
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Target Finger Positions:</span>
                <div className="space-y-1.5">
                  {lesson.dots.map(dotNum => {
                    const finger = FINGER_MAPPING.find(f => f.dot === dotNum);
                    return (
                      <div key={dotNum} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                        <span>Dot {dotNum}: {finger?.hand} Hand – {finger?.finger}</span>
                        <span className="text-cyan-400 font-mono">{finger?.motor}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Launch Practice for this Character */}
            <button
              onClick={() => navigateTo('practice_mode', { targetChar: lesson.char, targetDots: lesson.dots })}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Practise Character "{lesson.char}" Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FingerBrailleTrainingScreen;
