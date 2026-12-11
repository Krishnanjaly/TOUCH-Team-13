import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService from '../services/FingerBrailleService';
import nodeMCUService from '../services/NodeMCUService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import FingerHandMap from '../components/FingerHandMap';
import { Layers, Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

const PassiveLearningScreen = () => {
  const { userProfile } = useApp();
  const [selectedLang, setSelectedLang] = useState(
    ['en', 'hi', 'ml'].includes(userProfile.preferredOutputLang) ? userProfile.preferredOutputLang : 'en'
  );
  const [currentCharIdx, setCurrentCharIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(2000);

  const lessons = fingerBrailleService.getLessonsByLanguage(selectedLang);
  const lesson = lessons[currentCharIdx] || lessons[0];

  useEffect(() => {
    let timer;
    if (isPlaying && lesson) {
      nodeMCUService.sendBraillePattern(lesson.pattern, Math.min(playbackSpeed - 200, 1200));
      timer = setTimeout(() => {
        setCurrentCharIdx((prev) => (prev + 1) % lessons.length);
      }, playbackSpeed);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentCharIdx, playbackSpeed, selectedLang, lessons.length]);

  useEffect(() => {
    return () => {
      nodeMCUService.stopAllMotors();
    };
  }, []);

  const handleManualRepeat = () => {
    if (lesson) {
      nodeMCUService.sendBraillePattern(lesson.pattern, userProfile.vibrationDurationMs || 1200);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Layers className="w-6 h-6 text-blue-400" />
          <span>Passive Tactile Learning Mode</span>
        </h2>
        <p className="text-xs text-slate-400">
          Automated progressive Finger Braille demonstrations sent directly to glove vibration motors.
        </p>
      </div>

      {/* Language Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'en', label: 'English' },
          { id: 'hi', label: 'Hindi' },
          { id: 'ml', label: 'Malayalam' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setIsPlaying(false);
              setSelectedLang(t.id);
              setCurrentCharIdx(0);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              selectedLang === t.id
                ? 'bg-blue-500 text-white border-blue-400'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`py-3 px-6 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
              isPlaying
                ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-950'
                : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? 'Pause Auto Demonstration' : 'Auto Play Demonstration'}</span>
          </button>

          <button
            onClick={handleManualRepeat}
            className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            title="Repeat Tactile Vibration"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-400 font-bold">Speed:</span>
          {[
            { label: 'Slow (3s)', ms: 3000 },
            { label: 'Normal (2s)', ms: 2000 },
            { label: 'Fast (1s)', ms: 1000 },
          ].map((s) => (
            <button
              key={s.ms}
              onClick={() => setPlaybackSpeed(s.ms)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                playbackSpeed === s.ms ? 'bg-cyan-500 text-slate-950' : 'bg-slate-950 text-slate-400'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 p-4 rounded-3xl shadow-xl flex items-center justify-between gap-4">
        <button
          onClick={() => setCurrentCharIdx((prev) => Math.max(0, prev - 1))}
          disabled={currentCharIdx === 0}
          className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="text-3xl font-black text-slate-100">{lesson.char}</div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Lesson {currentCharIdx + 1} of {lessons.length} • {lesson.description}
          </p>
        </div>

        <button
          onClick={() => setCurrentCharIdx((prev) => (prev + 1) % lessons.length)}
          className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="flex flex-col items-center justify-center p-4 bg-slate-900/60 border border-slate-800 rounded-3xl shadow-xl">
          <BrailleDotDisplay pattern={lesson.pattern} size="large" />
        </div>

        <div className="md:col-span-2">
          <FingerHandMap activePattern={lesson.pattern} />
        </div>
      </div>
    </div>
  );
};

export default PassiveLearningScreen;
