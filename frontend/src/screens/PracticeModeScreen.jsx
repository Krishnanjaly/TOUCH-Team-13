import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import esp32Service from '../services/ESP32Service';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import { getOutputLanguageMeta } from '../utils/outputLanguageStorage';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Zap,
  RotateCcw,
  Globe,
  Hand,
  Cpu,
} from 'lucide-react';

const LEFT_HAND_FINGERS = FINGER_MAPPING.filter((f) => f.hand === 'Left');
const RIGHT_HAND_FINGERS = FINGER_MAPPING.filter((f) => f.hand === 'Right');

const PracticeModeScreen = () => {
  const { screenParams, outputLanguage, demoMode, deviceState, recordPracticeResult, navigateTo } = useApp();

  const lessons = fingerBrailleService.getLessonsByLanguage(outputLanguage);
  const langMeta = getOutputLanguageMeta(outputLanguage);

  const initialIdx = screenParams.targetChar
    ? Math.max(0, lessons.findIndex((l) => l.char === screenParams.targetChar))
    : 0;
  const [lessonIdx, setLessonIdx] = useState(initialIdx);

  useEffect(() => {
    if (screenParams.targetChar) {
      const idx = lessons.findIndex((l) => l.char === screenParams.targetChar);
      setLessonIdx(idx >= 0 ? idx : 0);
    } else {
      setLessonIdx(0);
    }
  }, [outputLanguage, screenParams.targetChar]);

  const matchedLesson = lessons[lessonIdx] || lessons[0];
  const activeLesson =
    screenParams.targetChar && lessons.some((l) => l.char === screenParams.targetChar)
      ? matchedLesson
      : screenParams.targetChar && !screenParams.language
        ? { char: screenParams.targetChar, dots: screenParams.targetDots || [1], id: screenParams.lessonId || screenParams.targetChar }
        : matchedLesson;

  const targetChar = activeLesson.char;
  const targetDots = activeLesson.dots;

  const expectedPattern = [false, false, false, false, false, false];
  targetDots.forEach((d) => {
    if (d >= 1 && d <= 6) expectedPattern[d - 1] = true;
  });

  const [userPattern, setUserPattern] = useState([false, false, false, false, false, false]);
  const [flexNormalized, setFlexNormalized] = useState(null);
  const [rawFlexReadings, setRawFlexReadings] = useState(null);
  const [sensorSource, setSensorSource] = useState('manual'); // 'manual' | 'simulated' | 'hardware'
  const [evaluation, setEvaluation] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isReadingSensors, setIsReadingSensors] = useState(false);
  const [sensorNotice, setSensorNotice] = useState(null);
  const [sensorError, setSensorError] = useState(false);

  useEffect(() => {
    setEvaluation(null);
    setUserPattern([false, false, false, false, false, false]);
    setFlexNormalized(null);
    setRawFlexReadings(null);
    setSensorSource('manual');
    setSensorNotice(null);
    setSensorError(false);
  }, [targetChar, outputLanguage]);

  const handleFingerToggle = (dotIdx) => {
    setFlexNormalized(null);
    setRawFlexReadings(null);
    setSensorSource('manual');
    setUserPattern((prev) => {
      const updated = [...prev];
      updated[dotIdx] = !updated[dotIdx];
      return updated;
    });
  };

  const handleReadLiveFlexSensors = async () => {
    setSensorNotice(null);
    setSensorError(false);

    if (demoMode) {
      const flexValues = esp32Service.simulateFlexInput(expectedPattern);
      setFlexNormalized(flexValues);
      setRawFlexReadings(null);
      setSensorSource('simulated');
      setUserPattern(flexValues.map((v) => v >= 0.5));
      setSensorNotice('Simulated flex sensor reading captured (Demo Mode).');
      return;
    }

    setIsReadingSensors(true);
    const res = await esp32Service.getSensorData();
    setIsReadingSensors(false);

    if (res.error) {
      setSensorError(true);
      setSensorNotice(`ESP32 sensor read failed: ${res.error}`);
      return;
    }

    const raw = Array.isArray(res.rawFlex) ? res.rawFlex : Array.isArray(res.flexSensors) ? res.flexSensors : [];
    const normalized = fingerBrailleService.normalizeFlexValues(raw);
    const thresholds = fingerBrailleService.getCalibration().thresholds;
    setRawFlexReadings(raw);
    setFlexNormalized(normalized);
    setSensorSource('hardware');
    setUserPattern(normalized.map((v, i) => (v !== null ? v >= (thresholds[i] ?? 0.5) : false)));
    setSensorNotice('Live ESP32 flex sensor readings captured and normalized.');
  };

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    const inputForEval = flexNormalized || userPattern;
    const evalRes = fingerBrailleService.evaluatePattern(targetDots, inputForEval);
    setEvaluation(evalRes);

    await recordPracticeResult({
      character: targetChar,
      lessonId: activeLesson.id || targetChar,
      language: outputLanguage,
      accuracy: evalRes.accuracy,
      isFullyCorrect: evalRes.isFullyCorrect,
      source: flexNormalized ? (demoMode ? 'simulated-flex' : 'hardware-flex') : 'manual-tap',
    });
    setIsEvaluating(false);
  };

  const handleReset = () => {
    setUserPattern([false, false, false, false, false, false]);
    setFlexNormalized(null);
    setRawFlexReadings(null);
    setSensorSource('manual');
    setEvaluation(null);
    setSensorNotice(null);
    setSensorError(false);
  };

  const activeUserDots = userPattern
    .map((on, idx) => (on ? idx + 1 : null))
    .filter(Boolean);

  const renderHandCard = (title, accentColor, fingers) => (
    <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${accentColor}`}>
            <Hand className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
              {title}
            </h3>
            <p className="text-[10px] text-slate-400">
              Dots {fingers.map((f) => f.dot).join(', ')} • Tap finger or capture sensor
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {fingers.map((f) => f.motor).join(' / ')}
        </span>
      </div>

      <div className="space-y-2">
        {fingers.map((mapping) => {
          const dotIdx = mapping.dot - 1;
          const isActive = Boolean(userPattern[dotIdx]);
          const flexVal = flexNormalized ? flexNormalized[dotIdx] : null;
          const rawVal = rawFlexReadings ? rawFlexReadings[dotIdx] : null;
          const dotFeedback = evaluation?.fingerFeedback?.[dotIdx];

          return (
            <button
              key={mapping.dot}
              type="button"
              onClick={() => handleFingerToggle(dotIdx)}
              className={`w-full min-h-[60px] p-3 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer relative overflow-hidden ${
                isActive
                  ? 'bg-blue-950/80 border-cyan-400 text-cyan-100 ring-1 ring-cyan-400/40 shadow-md'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-cyan-400">
                      Dot {mapping.dot}
                    </span>
                    <span className="text-xs font-bold text-slate-100 truncate">
                      {mapping.finger}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      ({mapping.motor})
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                    <span>
                      Sensor:{' '}
                      <span className="font-mono text-slate-200">
                        {flexVal !== null && flexVal !== undefined
                          ? `${Math.round(flexVal * 100)}%`
                          : sensorSource === 'manual' && isActive
                            ? 'Manual Active'
                            : 'Idle'}
                      </span>
                    </span>
                    {rawVal !== null && rawVal !== undefined && (
                      <span className="font-mono text-[10px] text-cyan-300">
                        Raw: {rawVal}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                      isActive
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isActive ? 'FLEXED' : 'IDLE'}
                  </span>

                  {dotFeedback && (
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        dotFeedback.status === 'correct'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                          : 'bg-rose-950 text-rose-300 border border-rose-700'
                      }`}
                    >
                      {dotFeedback.status}
                    </span>
                  )}
                </div>
              </div>

              {flexVal !== null && flexVal !== undefined && (
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full transition-all duration-300 ${
                      flexVal >= 0.5 ? 'bg-cyan-400' : 'bg-slate-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, flexVal * 100))}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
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
              <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="truncate">Practice Mode</span>
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Form 6-dot pattern & verify flex input
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-950/80 border border-purple-700/70 text-purple-200 text-[10px] font-bold shrink-0">
          <Globe className="w-3 h-3 text-purple-400" />
          <span>{langMeta.name}</span>
        </div>
      </div>

      {/* Target Character, Active Dots & Character Picker */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 bg-purple-950 border border-purple-800 px-2.5 py-0.5 rounded-full">
              Target Character
            </span>
            <div className="text-5xl font-black text-slate-100 mt-1.5 leading-none">
              {targetChar}
            </div>
          </div>

          <div className="text-right space-y-1.5 shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Expected Dots
            </div>
            <div className="px-3 py-1.5 rounded-2xl bg-slate-950 border border-purple-500/40 font-mono text-sm font-black text-purple-300">
              {targetDots.join(', ')}
            </div>
          </div>
        </div>

        {/* Character Selection */}
        <div className="space-y-1.5">
          <label
            htmlFor="practice-char-select"
            className="text-[11px] font-semibold text-slate-400 block"
          >
            Select Character ({langMeta.name})
          </label>
          <select
            id="practice-char-select"
            value={lessonIdx}
            onChange={(e) => setLessonIdx(Number(e.target.value))}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm font-bold focus:outline-none focus:border-purple-400"
          >
            {lessons.map((l, idx) => (
              <option key={l.id} value={idx}>
                {l.char} (Dots {l.dots.join(', ')})
              </option>
            ))}
          </select>
        </div>

        {/* Flex Sensor Input Trigger */}
        <button
          type="button"
          onClick={handleReadLiveFlexSensors}
          disabled={isReadingSensors}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          {isReadingSensors ? (
            <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
          ) : (
            <Zap className="w-4 h-4 text-cyan-400" />
          )}
          <span>
            {demoMode
              ? 'Simulate Flex Sensor Input'
              : isReadingSensors
                ? 'Reading ESP32 Sensors...'
                : 'Capture Live Glove Flex Sensors'}
          </span>
        </button>
      </section>

      {/* ESP32 Sensor Readings & Feedback */}
      <section className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-200">
            <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>ESP32 Sensor Feedback</span>
          </div>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
              demoMode
                ? 'bg-amber-950/70 border-amber-700/60 text-amber-300'
                : deviceState.connected
                  ? 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300'
                  : 'bg-rose-950/70 border-rose-700/60 text-rose-300'
            }`}
          >
            {demoMode ? 'Demo Simulation' : deviceState.connected ? `Connected • ${deviceState.ipAddress}` : 'Disconnected'}
          </span>
        </div>

        {sensorNotice ? (
          <p className={`text-[11px] font-mono ${sensorError ? 'text-rose-300' : 'text-cyan-300'}`}>
            {sensorNotice}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400">
            Tap dots on the Braille grid or fingers below, or read flex sensors from your ESP32 glove.
          </p>
        )}

        {(rawFlexReadings || (!demoMode && deviceState.connected && deviceState.rawFlexSensors?.some((v) => v > 0))) && (
          <div className="grid grid-cols-6 gap-1.5 pt-1">
            {(rawFlexReadings || deviceState.rawFlexSensors || []).slice(0, 6).map((val, idx) => (
              <div
                key={idx}
                className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-center"
              >
                <div className="text-[9px] text-slate-500 font-bold">D{idx + 1}</div>
                <div className="text-[11px] font-mono text-cyan-300 font-bold">
                  {val ?? '--'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Centered Six-Dot Interactive Braille Grid */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl flex flex-col items-center space-y-3">
        <div className="w-full flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-300">
            Your 6-Dot Pattern
          </span>
          <span className="font-mono text-cyan-400 font-bold">
            Dots: {activeUserDots.length > 0 ? activeUserDots.join(', ') : 'None'}
          </span>
        </div>

        <BrailleDotDisplay
          pattern={userPattern}
          interactive={true}
          onDotClick={handleFingerToggle}
          size="large"
        />

        <p className="text-[11px] text-slate-400 text-center">
          Tap any Braille dot above or finger card below to toggle
        </p>
      </section>

      {/* Vertically Stacked Glove Finger Mapping Cards */}
      {renderHandCard(
        'Left Hand (Glove)',
        'bg-blue-500/15 border-blue-500/30 text-blue-400',
        LEFT_HAND_FINGERS
      )}

      {renderHandCard(
        'Right Hand (Glove)',
        'bg-purple-500/15 border-purple-500/30 text-purple-400',
        RIGHT_HAND_FINGERS
      )}

      {/* Evaluate & Reset Action Controls */}
      <div className="flex flex-col gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleEvaluate}
          disabled={isEvaluating}
          className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-extrabold text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          {isEvaluating ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          <span>Compare &amp; Evaluate</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="w-full min-h-[46px] py-3 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>
      </div>

      {/* Evaluation Feedback Card */}
      {evaluation && (
        <section
          className={`p-4 rounded-3xl border shadow-2xl space-y-3 transition-all ${
            evaluation.isFullyCorrect
              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-100'
              : 'bg-rose-950/80 border-rose-500 text-rose-100'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {evaluation.isFullyCorrect ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-7 h-7 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <h3 className="text-base font-black leading-tight">
                  {evaluation.isFullyCorrect ? '✓ Correct Pattern Formed!' : '✗ Pattern Incorrect'}
                </h3>
                <p className="text-xs opacity-90 mt-1">{evaluation.generalFeedback}</p>
              </div>
            </div>
            <div className="text-right font-mono text-2xl font-black shrink-0">
              {evaluation.accuracy}%
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setLessonIdx((prev) => (prev + 1) % lessons.length)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-slate-900 border border-slate-700 text-xs font-bold hover:text-white cursor-pointer"
            >
              Next Character →
            </button>
            <button
              type="button"
              onClick={() => navigateTo('feedback', { evaluation, targetChar })}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-slate-950 border border-slate-700 text-xs font-bold hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>View Detailed Diagnostic Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default PracticeModeScreen;
