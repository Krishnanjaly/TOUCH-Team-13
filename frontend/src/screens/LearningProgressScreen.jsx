import React from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService from '../services/FingerBrailleService';
import { getOutputLanguageMeta } from '../utils/outputLanguageStorage';
import {
  BarChart3,
  Award,
  BookOpen,
  Target,
  Sparkles,
  CheckCircle2,
  Clock,
  Globe,
  ArrowLeft,
} from 'lucide-react';

const LearningProgressScreen = () => {
  const { learningStats, userProfile, outputLanguage, navigateTo } = useApp();

  const masteredSet = new Set(learningStats.masteredChars || []);
  const completedSet = new Set(learningStats.completedLessons || []);
  const curriculum = fingerBrailleService.getLessonsByLanguage(outputLanguage);
  const langMeta = getOutputLanguageMeta(outputLanguage);
  const recentAttempts = learningStats.recentAttempts || [];

  const STAT_CARDS = [
    {
      label: 'Characters Mastered',
      value: learningStats.charactersLearned || 0,
      icon: Award,
      iconColor: 'text-cyan-400',
      valueColor: 'text-slate-100',
    },
    {
      label: 'Practice Attempts',
      value: learningStats.practiceSessions || 0,
      icon: BookOpen,
      iconColor: 'text-blue-400',
      valueColor: 'text-slate-100',
    },
    {
      label: 'Average Accuracy',
      value: `${learningStats.accuracy || 0}%`,
      icon: Target,
      iconColor: 'text-purple-400',
      valueColor: 'text-emerald-400',
    },
    {
      label: 'Lessons Completed',
      value: (learningStats.completedLessons || []).length,
      icon: Sparkles,
      iconColor: 'text-pink-400',
      valueColor: 'text-cyan-300',
    },
  ];

  return (
    <div
      className="max-w-md mx-auto w-full px-3 pt-1 pb-28 space-y-4 overflow-x-hidden"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Compact Mobile Header with Back Button & Progress Title */}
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
            <h1 className="text-lg font-black text-slate-100 leading-tight truncate flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">Progress</span>
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Activity stats &amp; character mastery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-300 text-[10px] font-bold shrink-0">
          <Globe className="w-3 h-3 text-cyan-400" />
          <span>{langMeta.name}</span>
        </div>
      </div>

      {/* Main Level & Progress Bar Card */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 border border-emerald-800 px-2.5 py-0.5 rounded-full">
              Current Learning Tier
            </span>
            <h2 className="text-lg font-black text-slate-100 mt-1.5 truncate">
              {userProfile.learningLevel || 'Beginner'} Level
            </h2>
          </div>
          <span className="text-2xl font-black text-cyan-300 font-mono shrink-0">
            {learningStats.levelProgress || 0}%
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="w-full h-3.5 bg-slate-950 rounded-full border border-slate-800 p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-emerald-400 transition-all duration-500 shadow-md"
              style={{ width: `${Math.min(100, Math.max(0, learningStats.levelProgress || 0))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>Beginner</span>
            <span>Intermediate</span>
            <span>Advanced</span>
          </div>
        </div>
      </section>

      {/* Compact 2x2 Mobile Statistic Cards */}
      <section className="grid grid-cols-2 gap-2.5">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-3.5 rounded-3xl bg-slate-900/80 border border-slate-800 shadow-lg flex flex-col justify-between min-h-[104px]"
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${card.iconColor}`} />
                </div>
                <span className={`text-2xl font-black font-mono ${card.valueColor}`}>
                  {card.value}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-semibold mt-2 leading-tight">
                {card.label}
              </div>
            </div>
          );
        })}
      </section>

      {/* Character Mastery Grid (Synced with Global Output Language) */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Character Mastery Grid</span>
          </h2>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-800 text-cyan-300 text-[10px] font-bold shrink-0">
            <Globe className="w-3 h-3" />
            <span>{langMeta.shortLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {curriculum.map((lesson) => {
            const isMastered = masteredSet.has(lesson.char) || completedSet.has(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() =>
                  navigateTo('practice_mode', {
                    targetChar: lesson.char,
                    targetDots: lesson.dots,
                    lessonId: lesson.id,
                  })
                }
                className={`min-h-[64px] p-2 rounded-2xl border text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center ${
                  isMastered
                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200 font-bold shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                }`}
              >
                <span className="text-lg font-black leading-none">{lesson.char}</span>
                <span className={`text-[9px] mt-1 font-semibold ${isMastered ? 'text-emerald-300' : 'text-slate-400'}`}>
                  {isMastered ? '✓ Mastered' : 'Practice'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Practice Attempts */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Recent Practice Attempts</span>
          </h2>
          <span className="text-[10px] font-mono text-slate-400">
            {recentAttempts.length} logged
          </span>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-1">
            <p className="text-xs text-slate-400">
              No practice attempts recorded yet.
            </p>
            <p className="text-[11px] text-slate-500">
              Try Practice Mode to record your accuracy.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
            {recentAttempts.slice(0, 10).map((att, idx) => (
              <div
                key={idx}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 font-black text-base text-cyan-300 flex items-center justify-center shrink-0">
                    {att.character}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 uppercase font-mono">
                      {att.language}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">
                      {att.source || 'practice'}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono font-black text-sm shrink-0 ${
                    att.isFullyCorrect ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {att.accuracy}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default LearningProgressScreen;
