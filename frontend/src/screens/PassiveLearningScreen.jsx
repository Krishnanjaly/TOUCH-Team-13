import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import esp32Service from '../services/ESP32Service';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import { getOutputLanguageMeta } from '../utils/outputLanguageStorage';
import {
  Layers,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Globe,
  Zap,
  Hand,
} from 'lucide-react';

const LEFT_HAND_FINGERS = FINGER_MAPPING.filter((f) => f.hand === 'Left');
const RIGHT_HAND_FINGERS = FINGER_MAPPING.filter((f) => f.hand === 'Right');

const PassiveLearningScreen = () => {
  const { userProfile, outputLanguage, demoMode, deviceState, navigateTo } = useApp();
  const [currentCharIdx, setCurrentCharIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(2000);
  const [vibrationNotice, setVibrationNotice] = useState('');

  const lessons = fingerBrailleService.getLessonsByLanguage(outputLanguage);
  const lesson = lessons[currentCharIdx] || lessons[0];
  const langMeta = getOutputLanguageMeta(outputLanguage);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentCharIdx(0);
    setVibrationNotice('');
    esp32Service.stopAllMotors();
  }, [outputLanguage]);

  useEffect(() => {
    let timer;
    if (isPlaying && lesson) {
      esp32Service
        .sendBraillePattern(lesson.pattern, Math.min(playbackSpeed - 200, 1200))
        .then((res) => {
          if (res?.success) {
            setVibrationNotice(`Vibrating "${lesson.char}" (${res.mode}) • Dots ${lesson.dots.join(', ')}`);
          } else if (res?.error) {
            setVibrationNotice(`Glove warning: ${res.error}`);
          }
        });

      timer = setTimeout(() => {
        setCurrentCharIdx((prev) => (prev + 1) % lessons.length);
      }, playbackSpeed);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentCharIdx, playbackSpeed, outputLanguage, lessons.length, lesson]);

  useEffect(() => {
    return () => {
      esp32Service.stopAllMotors();
    };
  }, []);

  const handleManualRepeat = async () => {
    if (!lesson) return;
    setVibrationNotice(`Vibrating "${lesson.char}" on glove...`);
    const res = await esp32Service.sendBraillePattern(
      lesson.pattern,
      userProfile.vibrationDurationMs || 1200
    );
    setVibrationNotice(
      res.success
        ? `Sent "${lesson.char}" (Dots: ${lesson.dots.join(', ')}) to motors (${res.mode}).`
        : `Glove pulse failed: ${res.error}`
    );
  };

  const handleReset = async () => {
    setIsPlaying(false);
    setCurrentCharIdx(0);
    await esp32Service.stopAllMotors();
    setVibrationNotice('Playback reset to Lesson 1. Motors stopped.');
  };

  const renderHandGroup = (title, accentClass, fingers) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Hand className={`w-3.5 h-3.5 ${accentClass}`} />
          <span>{title}</span>
        </span>
        <span className="text-[10px] font-mono text-slate-400">
          {fingers.map((f) => f.motor).join(' • ')}
        </span>
      </div>

      <div className="space-y-1.5">
        {fingers.map((mapping) => {
          const isActive = Boolean(lesson.pattern?.[mapping.dot - 1]);
          return (
            <div
              key={mapping.dot}
              className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                isActive
                  ? 'bg-blue-950/80 border-cyan-400 text-cyan-100 ring-1 ring-cyan-400/30 shadow-md'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-tr from-cyan-500 to-blue-600 text-slate-950'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {mapping.dot}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {mapping.finger}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Motor {mapping.motor}
                  </div>
                </div>
              </div>

              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {isActive ? 'VIBRATING' : 'IDLE'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="max-w-md mx-auto w-full px-3 pt-1 pb-28 space-y-4 overflow-x-hidden"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Compact Mobile Header */}
      <div className="flex items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('finger_braille_training')}
            aria-label="Back to Training Module"
            className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h1 className="text-lg font-black text-slate-100 leading-tight truncate flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="truncate">Passive Mode</span>
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Tactile motor demonstration
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-950/80 border border-blue-700/70 text-blue-200 text-[10px] font-bold shrink-0">
          <Globe className="w-3 h-3 text-blue-400" />
          <span>{langMeta.name}</span>
        </div>
      </div>

      {/* Global Output Language Indicator */}
      <div className="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 px-3.5 py-2.5 rounded-2xl">
        <div className="flex items-center gap-2 min-w-0 text-xs text-slate-300">
          <Globe className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="font-semibold truncate">Output Language:</span>
          <span className="px-2 py-0.5 rounded-full bg-blue-950 border border-blue-700 text-blue-200 font-bold text-[11px] truncate">
            {langMeta.name} ({langMeta.nativeName})
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400 shrink-0">
          {lessons.length} chars
        </span>
      </div>

      {/* Playback Controls & Speed Card */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          className={`w-full min-h-[50px] py-3 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
            isPlaying
              ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-950'
              : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
          }`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{isPlaying ? 'Pause Auto Demonstration' : 'Auto Play Demonstration'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleManualRepeat}
            className="min-h-[44px] py-2.5 px-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>Feel on Glove</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] py-2.5 px-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Reset</span>
          </button>
        </div>

        {/* Speed Selector */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-bold uppercase tracking-wider">
              Playback Speed
            </span>
            <span className="font-mono text-slate-400">
              {demoMode ? 'Demo Mode' : deviceState.connected ? 'ESP32 Connected' : 'ESP32 Disconnected'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Slow (3s)', ms: 3000 },
              { label: 'Normal (2s)', ms: 2000 },
              { label: 'Fast (1s)', ms: 1000 },
            ].map((s) => (
              <button
                key={s.ms}
                type="button"
                onClick={() => setPlaybackSpeed(s.ms)}
                className={`min-h-[40px] px-2 py-2 rounded-2xl text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                  playbackSpeed === s.ms
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Prominent Current Character & Lesson Navigation Card */}
      <section className="rounded-3xl bg-slate-950 border border-slate-800 p-4 shadow-xl flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCurrentCharIdx((prev) => Math.max(0, prev - 1))}
          disabled={currentCharIdx === 0}
          aria-label="Previous Character"
          className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-200 disabled:opacity-30 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center min-w-0 flex-1">
          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-950 border border-blue-800 px-2.5 py-0.5 rounded-full">
            Lesson {currentCharIdx + 1} of {lessons.length}
          </span>
          <div className="text-5xl font-black text-slate-100 mt-1.5 leading-none">
            {lesson.char}
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-1.5 truncate">
            Active Dots: {lesson.dots.join(', ')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCurrentCharIdx((prev) => (prev + 1) % lessons.length)}
          aria-label="Next Character"
          className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </section>

      {/* Six-Dot Braille Grid */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl flex flex-col items-center space-y-3">
        <BrailleDotDisplay pattern={lesson.pattern} size="large" />
        <p className="text-xs text-slate-400 text-center">
          Dots:{' '}
          <span className="font-mono text-cyan-400 font-bold">
            {lesson.dots.join(', ')}
          </span>
        </p>
      </section>

      {/* Finger Configuration & Vibration Mapping Below Grid */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-4">
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Finger Configuration &amp; Vibration Mapping
          </h2>
          <div className="p-3 rounded-2xl bg-blue-950/40 border border-blue-800/70 text-blue-200 text-xs font-semibold">
            {lesson.description}
          </div>
        </div>

        {renderHandGroup('Left Hand Motors', 'text-blue-400', LEFT_HAND_FINGERS)}
        {renderHandGroup('Right Hand Motors', 'text-purple-400', RIGHT_HAND_FINGERS)}

        {vibrationNotice && (
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 text-center">
            {vibrationNotice}
          </div>
        )}
      </section>
    </div>
  );
};

export default PassiveLearningScreen;
