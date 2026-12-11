import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService from '../services/FingerBrailleService';
import nodeMCUService from '../services/NodeMCUService';
import FingerHandMap from '../components/FingerHandMap';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  Zap,
  RotateCcw,
} from 'lucide-react';

const PracticeModeScreen = () => {
  const { screenParams, demoMode, recordPracticeResult, navigateTo } = useApp();

  const [selectedLang, setSelectedLang] = useState(screenParams.language || 'en');
  const lessons = fingerBrailleService.getLessonsByLanguage(selectedLang);

  const initialIdx = screenParams.targetChar
    ? Math.max(0, lessons.findIndex((l) => l.char === screenParams.targetChar))
    : 0;
  const [lessonIdx, setLessonIdx] = useState(initialIdx);

  const activeLesson =
    screenParams.targetChar && !screenParams.language
      ? { char: screenParams.targetChar, dots: screenParams.targetDots || [1], id: screenParams.lessonId || screenParams.targetChar }
      : lessons[lessonIdx] || lessons[0];

  const targetChar = activeLesson.char;
  const targetDots = activeLesson.dots;

  const expectedPattern = [false, false, false, false, false, false];
  targetDots.forEach((d) => {
    if (d >= 1 && d <= 6) expectedPattern[d - 1] = true;
  });

  const [userPattern, setUserPattern] = useState([false, false, false, false, false, false]);
  const [flexNormalized, setFlexNormalized] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [sensorNotice, setSensorNotice] = useState(null);

  useEffect(() => {
    setEvaluation(null);
    setUserPattern([false, false, false, false, false, false]);
    setFlexNormalized(null);
    setSensorNotice(null);
  }, [targetChar, selectedLang]);

  const handleFingerToggle = (dotIdx) => {
    setFlexNormalized(null);
    setUserPattern((prev) => {
      const updated = [...prev];
      updated[dotIdx] = !updated[dotIdx];
      return updated;
    });
  };

  const handleReadLiveFlexSensors = async () => {
    setSensorNotice(null);
    if (demoMode) {
      const flexValues = nodeMCUService.simulateFlexInput(expectedPattern);
      setFlexNormalized(flexValues);
      setUserPattern(flexValues.map((v) => v >= 0.5));
      setSensorNotice('Simulated flex sensor reading captured (Demo Mode).');
      return;
    }

    const res = await nodeMCUService.getSensorData();
    if (res.error) {
      setSensorNotice(`Hardware sensor read failed: ${res.error}`);
      return;
    }
    const raw = res.rawFlex || res.flexSensors || [];
    const normalized = fingerBrailleService.normalizeFlexValues(raw);
    const thresholds = fingerBrailleService.getCalibration().thresholds;
    setFlexNormalized(normalized);
    setUserPattern(normalized.map((v, i) => (v !== null ? v >= (thresholds[i] ?? 0.5) : false)));
    setSensorNotice('Live ESP8266 flex sensor values captured and normalized.');
  };

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    const inputForEval = flexNormalized || userPattern;
    const evalRes = fingerBrailleService.evaluatePattern(targetDots, inputForEval);
    setEvaluation(evalRes);

    await recordPracticeResult({
      character: targetChar,
      lessonId: activeLesson.id || targetChar,
      language: selectedLang,
      accuracy: evalRes.accuracy,
      isFullyCorrect: evalRes.isFullyCorrect,
      source: flexNormalized ? (demoMode ? 'simulated-flex' : 'hardware-flex') : 'manual-tap',
    });
    setIsEvaluating(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-purple-400" />
          <span>Finger Braille Practice Mode</span>
        </h2>
        <p className="text-xs text-slate-400">
          Form the 6-dot pattern by tapping fingers or reading calibrated flex sensors from the NodeMCU glove.
        </p>
      </div>

      {/* Lesson & Language Picker */}
      <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'en', label: 'English' },
            { id: 'hi', label: 'Hindi' },
            { id: 'ml', label: 'Malayalam' },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => {
                setSelectedLang(l.id);
                setLessonIdx(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                selectedLang === l.id ? 'bg-purple-500 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="practice-char-select" className="text-slate-400 font-bold">
            Character:
          </label>
          <select
            id="practice-char-select"
            value={lessonIdx}
            onChange={(e) => setLessonIdx(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-bold"
          >
            {lessons.map((l, idx) => (
              <option key={l.id} value={idx}>
                {l.char} (Dots {l.dots.join(',')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Target Prompt */}
      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950 border border-purple-800 px-2.5 py-1 rounded-full">
            Target Character
          </span>
          <div className="text-4xl font-black text-slate-100 mt-1">{targetChar}</div>
          <p className="text-xs text-slate-400 mt-1">
            Expected Active Dots: <span className="font-mono text-purple-300 font-bold">{targetDots.join(', ')}</span>
          </p>
        </div>

        <button
          onClick={handleReadLiveFlexSensors}
          className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-4 h-4 text-cyan-400" />
          <span>{demoMode ? 'Simulate Flex Sensor Input' : 'Capture Live Glove Flex Sensors'}</span>
        </button>
      </div>

      {sensorNotice && (
        <div className="text-xs font-mono text-cyan-300 px-2">{sensorNotice}</div>
      )}

      {/* Interactive Finger Map */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
          <span>FORM FINGER POSITION (TAP FINGERS OR CAPTURE FLEX SENSORS)</span>
          <span className="text-slate-500 font-mono">Interactive Mode</span>
        </div>
        <FingerHandMap
          activePattern={userPattern}
          flexSensors={flexNormalized}
          interactive={true}
          onFingerToggle={handleFingerToggle}
        />
      </div>

      {/* Evaluate / Reset */}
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
          onClick={() => {
            setUserPattern([false, false, false, false, false, false]);
            setFlexNormalized(null);
            setEvaluation(null);
          }}
          className="py-4 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>
      </div>

      {evaluation && (
        <div
          className={`p-5 rounded-3xl border shadow-2xl space-y-3 transition-all ${
            evaluation.isFullyCorrect
              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-100'
              : 'bg-rose-950/80 border-rose-500 text-rose-100'
          }`}
        >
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
            <div className="text-right font-mono text-2xl font-black">{evaluation.accuracy}%</div>
          </div>

          <div className="pt-2 flex flex-wrap justify-between gap-2">
            <button
              onClick={() => setLessonIdx((prev) => (prev + 1) % lessons.length)}
              className="py-2.5 px-4 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold hover:text-white cursor-pointer"
            >
              Next Character →
            </button>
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
