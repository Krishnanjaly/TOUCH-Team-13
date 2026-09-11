import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  BarChart3, 
  Award, 
  BookOpen, 
  Target, 
  Sparkles, 
  CheckCircle2, 
  Clock 
} from 'lucide-react';

const LearningProgressScreen = () => {
  const { learningStats, userProfile } = useApp();

  const allCharacters = [
    { char: 'A', status: 'mastered' },
    { char: 'B', status: 'mastered' },
    { char: 'C', status: 'mastered' },
    { char: 'D', status: 'mastered' },
    { char: 'E', status: 'mastered' },
    { char: 'F', status: 'mastered' },
    { char: 'G', status: 'mastered' },
    { char: 'H', status: 'mastered' },
    { char: 'I', status: 'mastered' },
    { char: 'J', status: 'mastered' },
    { char: 'क', status: 'mastered' },
    { char: 'म', status: 'mastered' },
    { char: 'ന', status: 'mastered' },
    { char: 'പ', status: 'mastered' },
    { char: 'K', status: 'learning' },
    { char: 'L', status: 'learning' },
    { char: 'M', status: 'learning' },
    { char: 'N', status: 'locked' },
    { char: 'O', status: 'locked' },
    { char: 'P', status: 'locked' },
    { char: 'Q', status: 'locked' },
    { char: 'R', status: 'locked' },
    { char: 'S', status: 'locked' },
    { char: 'T', status: 'locked' }
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-emerald-400" />
          <span>Finger Braille Learning Progress</span>
        </h2>
        <p className="text-xs text-slate-400">
          Tactile learning statistics, accuracy analytics & character mastery grid.
        </p>
      </div>

      {/* Main Level Progress Bar Card */}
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
            {learningStats.levelProgress}%
          </span>
        </div>

        {/* Visual Progress Bar */}
        <div className="space-y-1">
          <div className="w-full h-4 bg-slate-950 rounded-full border border-slate-800 p-0.5 overflow-hidden">
            <div 
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-emerald-400 transition-all duration-500 shadow-md"
              style={{ width: `${learningStats.levelProgress}%` }}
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
          <div className="text-2xl font-black text-slate-100">{learningStats.charactersLearned}</div>
          <div className="text-xs text-slate-400 font-medium">Characters Learned</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <BookOpen className="w-6 h-6 text-blue-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-slate-100">{learningStats.practiceSessions}</div>
          <div className="text-xs text-slate-400 font-medium">Practice Sessions</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Target className="w-6 h-6 text-purple-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-emerald-400">{learningStats.accuracy}%</div>
          <div className="text-xs text-slate-400 font-medium">Average Accuracy</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <Sparkles className="w-6 h-6 text-pink-400 mx-auto mb-1" />
          <div className="text-2xl font-black text-cyan-300">14</div>
          <div className="text-xs text-slate-400 font-medium">Characters Mastered</div>
        </div>
      </div>

      {/* Characters Mastered Grid (A-Z & Bharati) */}
      <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Finger Braille Character Mastery Grid</span>
          </h3>
          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Mastered</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Learning</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-700" /> Locked</span>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {allCharacters.map((item, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-2xl border text-center transition-all ${
                item.status === 'mastered'
                  ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200 font-bold shadow'
                  : item.status === 'learning'
                  ? 'bg-cyan-950/60 border-cyan-700 text-cyan-200 font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-600 font-normal'
              }`}
            >
              <div className="text-lg font-black">{item.char}</div>
              <div className="text-[10px] mt-0.5">
                {item.status === 'mastered' ? '✓' : item.status === 'learning' ? '...' : '🔒'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LearningProgressScreen;
