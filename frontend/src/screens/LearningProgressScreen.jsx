import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService from '../services/FingerBrailleService';
import { BarChart3, Award, BookOpen, Target, Sparkles, CheckCircle2, Clock } from 'lucide-react';

const LearningProgressScreen = () => {
  const { learningStats, userProfile, navigateTo } = useApp();
  const [gridLang, setGridLang] = useState('en');

  const masteredSet = new Set(learningStats.masteredChars || []);
  const completedSet = new Set(learningStats.completedLessons || []);
  const curriculum = fingerBrailleService.getLessonsByLanguage(gridLang);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-emerald-400" />
          <span>Finger Braille Learning Progress</span>
        </h2>
        <p className="text-xs text-slate-400">
          Real user activity statistics, accuracy analytics & character mastery synced with the backend.
        </p>
      </div>

      {/* Main Level Progress Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 border border-emerald-800 px-2.5 py-1 rounded-full">
              Current Learning Tier
            </span>
            <h3 className="text-xl font-bold text-slate-100 mt-1">
              {userProfile.learningLevel} Level
            </h3>
          </div>
          <span className="text-2xl font-black text-cyan-300 font-mono">
            {learningStats.levelProgress || 0}%
          </span>
        </div>

        <div className="space-y-1">
          <div className="w-full h-4 bg-slate-950 rounded-full border border-slate-800 p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-emerald-400 transition-all duration-500 shadow-md"
              style={{ width: `${learningStats.levelProgress || 0}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>Beginner (0%)</span>
            <span>Intermediate (50%)</span>
            <span>Advanced (100%)</span>
          </div>
        </div>
      </div>

      {/* Key Metric Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Award className="w-6 h-6 text-cyan-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-slate-100">{learningStats.charactersLearned || 0}</div>
          <div className="text-xs text-slate-400 font-medium">Characters Mastered</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <BookOpen className="w-6 h-6 text-blue-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-slate-100">{learningStats.practiceSessions || 0}</div>
          <div className="text-xs text-slate-400 font-medium">Practice Attempts</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Target className="w-6 h-6 text-purple-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-emerald-400">{learningStats.accuracy || 0}%</div>
          <div className="text-xs text-slate-400 font-medium">Average Accuracy</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Sparkles className="w-6 h-6 text-pink-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-cyan-300">{(learningStats.completedLessons || []).length}</div>
          <div className="text-xs text-slate-400 font-medium">Lessons Completed</div>
        </div>
      </div>

      {/* Dynamic Character Mastery Grid */}
      <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Character Mastery Grid</span>
          </h3>

          <div className="flex gap-1.5">
            {[
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'HI' },
              { id: 'ml', label: 'ML' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setGridLang(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  gridLang === tab.id ? 'bg-cyan-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {curriculum.map((lesson) => {
            const isMastered = masteredSet.has(lesson.char) || completedSet.has(lesson.id);
            return (
              <button
                key={lesson.id}
                onClick={() =>
                  navigateTo('practice_mode', {
                    targetChar: lesson.char,
                    targetDots: lesson.dots,
                    language: gridLang,
                    lessonId: lesson.id,
                  })
                }
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  isMastered
                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200 font-bold shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-cyan-500/40'
                }`}
              >
                <div className="text-lg font-black">{lesson.char}</div>
                <div className="text-[10px] mt-0.5">{isMastered ? '✓ Mastered' : 'Practice'}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Practice Attempts */}
      <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl space-y-3">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span>Recent Practice Attempts</span>
        </h3>
        {(learningStats.recentAttempts || []).length === 0 ? (
          <p className="text-xs text-slate-400">
            No practice attempts recorded yet. Try Practice Mode to track your accuracy!
          </p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {learningStats.recentAttempts.slice(0, 10).map((att, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-black text-base text-cyan-300">{att.character}</span>
                  <span className="text-slate-400 font-mono uppercase">{att.language}</span>
                  <span className="text-slate-500 text-[10px] font-mono">{att.source}</span>
                </div>
                <span className={`font-mono font-bold ${att.isFullyCorrect ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {att.accuracy}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningProgressScreen;
