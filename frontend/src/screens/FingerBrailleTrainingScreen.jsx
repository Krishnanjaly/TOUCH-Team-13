import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import nodeMCUService from '../services/NodeMCUService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import {
  GraduationCap,
  BookOpen,
  Layers,
  BarChart3,
  ArrowRight,
  Zap,
  CheckCircle2,
} from 'lucide-react';

const LANG_TABS = [
  { id: 'en', label: 'English Braille' },
  { id: 'hi', label: 'Hindi (Bharati)' },
  { id: 'ml', label: 'Malayalam (Bharati)' },
];

const FingerBrailleTrainingScreen = () => {
  const { navigateTo, userProfile, learningStats, markLessonCompleted } = useApp();
  const defaultLang = ['en', 'hi', 'ml'].includes(userProfile.preferredOutputLang)
    ? userProfile.preferredOutputLang
    : 'en';

  const [selectedLang, setSelectedLang] = useState(defaultLang);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [motorNotice, setMotorNotice] = useState('');

  const lessons = fingerBrailleService.getLessonsByLanguage(selectedLang);
  const lesson = lessons[selectedLessonIdx] || lessons[0];
  const isCompleted = (learningStats.completedLessons || []).includes(lesson.id) ||
    (learningStats.masteredChars || []).includes(lesson.char);

  const handleLanguageChange = (lang) => {
    setSelectedLang(lang);
    setSelectedLessonIdx(0);
    setMotorNotice('');
  };

  const handleDemonstrateOnGlove = async () => {
    setMotorNotice(`Vibrating pattern for "${lesson.char}" on glove...`);
    const res = await nodeMCUService.sendBraillePattern(lesson.pattern, userProfile.vibrationDurationMs || 1200);
    setMotorNotice(
      res.success
        ? `Sent "${lesson.char}" (${lesson.dots.join(', ')}) to 6 vibration motors (${res.mode}).`
        : `Motor pulse failed: ${res.error}`
    );
  };

  const handleMarkCompleted = async () => {
    await markLessonCompleted({ lessonId: lesson.id, character: lesson.char });
    setMotorNotice(`Lesson "${lesson.char}" marked completed and saved!`);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-cyan-400" />
          <span>Finger Braille Training Module</span>
        </h2>
        <p className="text-xs text-slate-400">
          Verified English, Hindi, and Malayalam Finger Braille lessons with glove vibration demonstrations.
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
          onClick={() => navigateTo('practice_mode', { targetChar: lesson.char, targetDots: lesson.dots, language: selectedLang, lessonId: lesson.id })}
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
          <div className="text-[11px] text-slate-400 mt-0.5">Saved stats & mastery</div>
        </button>
      </div>

      {/* Language Selector */}
      <div className="flex flex-wrap gap-2">
        {LANG_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleLanguageChange(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              selectedLang === tab.id
                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {tab.label} ({fingerBrailleService.getLessonsByLanguage(tab.id).length})
          </button>
        ))}
      </div>

      {/* Main Lesson View Card */}
      <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-4 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950 border border-cyan-800 px-2.5 py-1 rounded-full">
                Lesson {selectedLessonIdx + 1} of {lessons.length}
              </span>
              {isCompleted && (
                <span className="text-[10px] font-bold uppercase text-emerald-300 bg-emerald-950 border border-emerald-700 px-2.5 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              )}
            </div>
            <h3 className="text-2xl font-black text-slate-100 mt-1">
              Character: <span className="text-cyan-400">{lesson.char}</span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedLessonIdx((prev) => Math.max(0, prev - 1))}
              disabled={selectedLessonIdx === 0}
              className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer text-xs font-semibold"
            >
              Previous
            </button>
            <button
              onClick={() => setSelectedLessonIdx((prev) => Math.min(lessons.length - 1, prev + 1))}
              disabled={selectedLessonIdx >= lessons.length - 1}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold disabled:opacity-30 cursor-pointer text-xs"
            >
              Next Character
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col items-center justify-center p-6 bg-slate-950 border border-slate-800 rounded-2xl">
            <BrailleDotDisplay pattern={lesson.pattern} size="large" />
            <p className="text-xs text-slate-400 mt-4 text-center">
              Active Dots: <span className="font-mono text-cyan-400 font-bold">{lesson.dots.join(', ')}</span>
            </p>
          </div>

          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                Finger Configuration Instruction
              </h4>
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-800/80 text-cyan-200 text-sm font-semibold">
                {lesson.description}
              </div>

              <div className="space-y-1.5">
                {lesson.dots.map((dotNum) => {
                  const finger = FINGER_MAPPING.find((f) => f.dot === dotNum);
                  return (
                    <div
                      key={dotNum}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between"
                    >
                      <span>Dot {dotNum}: {finger?.hand} Hand – {finger?.finger}</span>
                      <span className="text-cyan-400 font-mono">{finger?.motor}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleDemonstrateOnGlove}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>Feel on Glove</span>
                </button>
                <button
                  onClick={handleMarkCompleted}
                  className="py-3 px-4 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Learned</span>
                </button>
              </div>

              <button
                onClick={() =>
                  navigateTo('practice_mode', {
                    targetChar: lesson.char,
                    targetDots: lesson.dots,
                    language: selectedLang,
                    lessonId: lesson.id,
                  })
                }
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Practise "{lesson.char}" Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {motorNotice && (
                <div className="text-[11px] font-mono text-cyan-300 text-center pt-1">{motorNotice}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FingerBrailleTrainingScreen;
