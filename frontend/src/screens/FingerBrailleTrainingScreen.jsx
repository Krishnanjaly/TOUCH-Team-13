import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import esp32Service from '../services/ESP32Service';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import { getOutputLanguageMeta } from '../utils/outputLanguageStorage';
import {
  GraduationCap,
  BookOpen,
  Layers,
  BarChart3,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Zap,
  CheckCircle2,
  Globe,
} from 'lucide-react';

const FingerBrailleTrainingScreen = () => {
  const { navigateTo, outputLanguage, userProfile, learningStats, markLessonCompleted } = useApp();
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [motorNotice, setMotorNotice] = useState('');

  useEffect(() => {
    setSelectedLessonIdx(0);
    setMotorNotice('');
  }, [outputLanguage]);

  const lessons = fingerBrailleService.getLessonsByLanguage(outputLanguage);
  const lesson = lessons[selectedLessonIdx] || lessons[0];
  const langMeta = getOutputLanguageMeta(outputLanguage);
  const isCompleted =
    (learningStats.completedLessons || []).includes(lesson.id) ||
    (learningStats.masteredChars || []).includes(lesson.char);

  const handleDemonstrateOnGlove = async () => {
    setMotorNotice(`Vibrating pattern for "${lesson.char}" on glove...`);
    const res = await esp32Service.sendBraillePattern(lesson.pattern, userProfile.vibrationDurationMs || 1200);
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

  const TRAINING_MODES = [
    {
      id: 'finger_braille_training',
      label: 'Learn',
      icon: GraduationCap,
      active: true,
      iconColor: 'text-cyan-400',
      activeClass: 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-lg shadow-cyan-500/15',
      onClick: () => navigateTo('finger_braille_training'),
    },
    {
      id: 'practice_mode',
      label: 'Practice',
      icon: BookOpen,
      active: false,
      iconColor: 'text-purple-400',
      activeClass: '',
      onClick: () =>
        navigateTo('practice_mode', {
          targetChar: lesson.char,
          targetDots: lesson.dots,
          lessonId: lesson.id,
        }),
    },
    {
      id: 'passive_learning',
      label: 'Passive',
      icon: Layers,
      active: false,
      iconColor: 'text-blue-400',
      activeClass: '',
      onClick: () => navigateTo('passive_learning'),
    },
    {
      id: 'learning_progress',
      label: 'Progress',
      icon: BarChart3,
      active: false,
      iconColor: 'text-emerald-400',
      activeClass: '',
      onClick: () => navigateTo('learning_progress'),
    },
  ];

  return (
    <div
      className="max-w-md mx-auto w-full px-3 pt-1 pb-28 space-y-4 overflow-x-hidden"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Compact Mobile Header with Back Button & Training Module Title */}
      <div className="flex items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label="Back to Dashboard"
            className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h1 className="text-lg font-black text-slate-100 leading-tight truncate">
              Training Module
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Finger Braille guided lessons
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-700/70 text-cyan-300 text-[10px] font-bold shrink-0">
          <Globe className="w-3 h-3 text-cyan-400" />
          <span>{langMeta.name}</span>
        </div>
      </div>

      {/* Mobile Navigation Tabs: Learn, Practice, Passive, Progress */}
      <div className="grid grid-cols-4 gap-2">
        {TRAINING_MODES.map((mode) => {
          const Icon = mode.icon;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={mode.onClick}
              className={`min-h-[64px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                mode.active
                  ? mode.activeClass
                  : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-4 h-4 ${mode.iconColor}`} />
              <span className="text-[11px] font-bold tracking-tight truncate">{mode.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Global Braille Language Bar */}
      <div className="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 px-3.5 py-2.5 rounded-2xl">
        <div className="flex items-center gap-2 min-w-0 text-xs text-slate-300">
          <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-semibold truncate">Active Braille:</span>
          <span className="px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-700 text-cyan-300 font-bold text-[11px] truncate">
            {langMeta.name} • {outputLanguage === 'en' ? 'English' : 'Bharati'}
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400 shrink-0">
          {lessons.length} chars
        </span>
      </div>

      {/* Main Vertically Stacked Mobile Lesson Card */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-3xl shadow-2xl space-y-4">
        {/* Prominent Lesson Number, Status & Character + Prev/Next Controls */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950 border border-cyan-800 px-2.5 py-0.5 rounded-full">
                Lesson {selectedLessonIdx + 1} of {lessons.length}
              </span>
              {isCompleted && (
                <span className="text-[10px] font-bold uppercase text-emerald-300 bg-emerald-950 border border-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Learned
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Character
              </span>
              <span className="text-4xl font-black text-cyan-400 leading-none">
                {lesson.char}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedLessonIdx((prev) => Math.max(0, prev - 1))}
              disabled={selectedLessonIdx === 0}
              aria-label="Previous Lesson"
              className="min-h-[42px] px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-slate-200 disabled:opacity-30 active:scale-95 transition-all cursor-pointer text-xs font-bold flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedLessonIdx((prev) => Math.min(lessons.length - 1, prev + 1))}
              disabled={selectedLessonIdx >= lessons.length - 1}
              aria-label="Next Lesson"
              className="min-h-[42px] px-3 py-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold disabled:opacity-30 active:scale-95 transition-all cursor-pointer text-xs flex items-center gap-1 shadow-md shadow-cyan-500/20"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Centered 6-Dot Braille Grid */}
        <div className="flex flex-col items-center justify-center p-4 bg-slate-950 border border-slate-800 rounded-2xl">
          <BrailleDotDisplay pattern={lesson.pattern} size="large" />
          <p className="text-xs text-slate-400 mt-3 text-center">
            Active Dots:{' '}
            <span className="font-mono text-cyan-400 font-bold">
              {lesson.dots.join(', ')}
            </span>
          </p>
        </div>

        {/* Finger Configuration Instructions Below Grid */}
        <div className="space-y-2.5">
          <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Finger Configuration Instruction
          </h2>
          <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-800/80 text-cyan-200 text-xs font-semibold leading-relaxed">
            {lesson.description}
          </div>

          <div className="space-y-1.5">
            {lesson.dots.map((dotNum) => {
              const finger = FINGER_MAPPING.find((f) => f.dot === dotNum);
              return (
                <div
                  key={dotNum}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between gap-2"
                >
                  <span className="truncate">
                    Dot {dotNum}: {finger?.hand} Hand – {finger?.finger}
                  </span>
                  <span className="text-cyan-400 font-mono shrink-0">{finger?.motor}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Accessible Secondary Actions: Feel on Glove & Mark Learned */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleDemonstrateOnGlove}
            className="min-h-[48px] py-3 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>Feel on Glove</span>
          </button>

          <button
            type="button"
            onClick={handleMarkCompleted}
            className="min-h-[48px] py-3 px-3 rounded-2xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Mark Learned</span>
          </button>
        </div>

        {/* Main Action: Practise Character */}
        <button
          type="button"
          onClick={() =>
            navigateTo('practice_mode', {
              targetChar: lesson.char,
              targetDots: lesson.dots,
              lessonId: lesson.id,
            })
          }
          className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Practise &quot;{lesson.char}&quot; Now</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>

        {motorNotice && (
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 text-center">
            {motorNotice}
          </div>
        )}
      </div>
    </div>
  );
};

export default FingerBrailleTrainingScreen;
