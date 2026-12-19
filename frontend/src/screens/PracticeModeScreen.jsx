import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import esp32Service from '../services/ESP32Service';
import { SUPPORTED_OUTPUT_LANGUAGES } from '../services/LanguageService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import GestureReferenceCard from '../components/GestureReferenceCard';
import { getOutputLanguageMeta } from '../utils/outputLanguageStorage';
import {
  FINGER_STATE_LABELS,
  loadGestureTemplateLibrary,
  saveCharacterTemplateOverride,
} from '../data/gestureTemplates';
import {
  TEN_FINGER_SLOTS,
  MPU_MOUNT_OPTIONS,
  MPU_MOUNT_STORAGE_KEY,
  createDefaultCalibration,
  loadStoredCalibration,
  saveStoredCalibration,
  detectSensorPolarity,
  mapRawReadingsToTenFingers,
  normalizeTenFingers,
  compareExpectedVsActualFingers,
  buildIndividualFingerFeedback,
  recognizeGestureFromFrames,
  buildVerifiedTemplateFromFrames,
} from '../services/GestureRecognitionService';
import {
  ArrowLeft,
  ArrowRight,
  Zap,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  WifiOff,
  Activity,
  Compass,
  Play,
  Square,
  RefreshCw,
  Sliders,
  Info,
  Save,
  Eye,
  BookOpen,
  Globe,
  Clock,
  Cpu,
  Hand,
  MessageSquare,
} from 'lucide-react';

const RECOGNITION_TIMELINE = [
  { id: 'waiting', label: 'Waiting for Gesture' },
  { id: 'reading', label: 'Reading Sensors' },
  { id: 'fingers', label: 'Analysing Finger Positions' },
  { id: 'movement', label: 'Analysing Hand Movement' },
  { id: 'comparing', label: 'Comparing Gesture' },
  { id: 'verifying', label: 'Verifying Result' },
];

const PracticeModeScreen = () => {
  const {
    screenParams,
    outputLanguage,
    setOutputLanguage,
    demoMode,
    deviceState,
    userProfile,
    recordPracticeResult,
    registerDevice,
    navigateTo,
  } = useApp();

  const langMeta = getOutputLanguageMeta(outputLanguage);

  // Per-language Gesture Template Library (preserves saved/verified character overrides)
  const [templates, setTemplates] = useState(() => loadGestureTemplateLibrary(outputLanguage));

  useEffect(() => {
    setTemplates(loadGestureTemplateLibrary(outputLanguage));
  }, [outputLanguage]);

  const initialIdx = screenParams.targetChar
    ? Math.max(0, templates.findIndex((t) => t.character === screenParams.targetChar))
    : 0;
  const [lessonIdx, setLessonIdx] = useState(initialIdx);

  useEffect(() => {
    if (screenParams.targetChar) {
      const idx = templates.findIndex((t) => t.character === screenParams.targetChar);
      setLessonIdx(idx >= 0 ? idx : 0);
    } else {
      setLessonIdx(0);
    }
  }, [outputLanguage, screenParams.targetChar, templates.length]);

  const activeTemplate = templates[lessonIdx] || templates[0];
  const targetChar = activeTemplate.character;
  const expectedPattern = activeTemplate.braille?.primaryPattern || [0, 0, 0, 0, 0, 0];
  const targetDots = activeTemplate.braille?.primaryDots || [];
  const allDotGroups = activeTemplate.braille?.allDotGroups || [];
  const progressPercent = templates.length > 0 ? Math.round(((lessonIdx + 1) / templates.length) * 100) : 0;

  // --- Section D: Braille Vibration State ---
  const [gloveTxStatus, setGloveTxStatus] = useState('Ready'); // Ready | Sending Pattern | Vibration Active | Completed | Connection Error
  const [gloveAckText, setGloveAckText] = useState('Awaiting Feel on Glove trigger.');
  const [gloveTxError, setGloveTxError] = useState(null);
  const gloveTimerRef = useRef(null);

  // --- Section E: Live Sensor Monitoring State (never fabricated) ---
  const [sensorSnapshot, setSensorSnapshot] = useState({
    live: false,
    tenRaw: Array(10).fill(null),
    channelCount: 0,
    mpu6050: { available: false, accel: null, gyro: null },
    error: null,
    updatedAt: null,
  });
  const [isPollingSensors, setIsPollingSensors] = useState(false);
  const [autoPollEnabled, setAutoPollEnabled] = useState(false);
  const [mpuMountPosition, setMpuMountPosition] = useState(() => {
    try {
      return localStorage.getItem(MPU_MOUNT_STORAGE_KEY) || 'unassigned';
    } catch {
      return 'unassigned';
    }
  });

  // --- Sections F, G, H, I: Recognition & Comparison State ---
  const [timelineStage, setTimelineStage] = useState('waiting');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const recognitionRunRef = useRef(0);
  const [attemptCount, setAttemptCount] = useState(1);
  const [recognitionOutcome, setRecognitionOutcome] = useState({
    status: 'WAITING', // WAITING | ANALYSING | CORRECT | INCORRECT | LOW CONFIDENCE | SENSOR ERROR
    detectedChar: null,
    matchScore: null,
    comparisons: compareExpectedVsActualFingers(activeTemplate, Array(10).fill(null)),
    feedback: { headline: 'Waiting for sensor readings.', items: [] },
    message: 'Press START RECOGNITION while wearing the glove to capture sensor readings.',
  });

  // --- Section J: Sensor Calibration State ---
  const [calibration, setCalibration] = useState(() => loadStoredCalibration());
  const [calibrationDraft, setCalibrationDraft] = useState(() => loadStoredCalibration());
  const [calibrationStep, setCalibrationStep] = useState(0); // 0 idle | 1 straight | 2 bent | 3 mpu | 4 ready
  const [calibrationBusy, setCalibrationBusy] = useState(false);
  const [calibrationNotice, setCalibrationNotice] = useState(null);
  const [calibrationError, setCalibrationError] = useState(null);
  const [recordingTemplate, setRecordingTemplate] = useState(false);

  // --- Section L: Show Gesture Drawer ---
  const [showGestureDrawer, setShowGestureDrawer] = useState(false);

  const resetRecognitionState = useCallback(
    (tpl) => {
      recognitionRunRef.current += 1;
      setIsRecognizing(false);
      setTimelineStage('waiting');
      setRecognitionOutcome({
        status: 'WAITING',
        detectedChar: null,
        matchScore: null,
        comparisons: compareExpectedVsActualFingers(tpl, Array(10).fill(null)),
        feedback: { headline: 'Waiting for sensor readings.', items: [] },
        message: 'Press START RECOGNITION while wearing the glove to evaluate your gesture.',
      });
    },
    []
  );

  useEffect(() => {
    setAttemptCount(1);
    setGloveTxStatus('Ready');
    setGloveAckText('Awaiting Feel on Glove trigger.');
    setGloveTxError(null);
    resetRecognitionState(activeTemplate);
  }, [targetChar, outputLanguage, resetRecognitionState]);

  useEffect(() => {
    return () => {
      recognitionRunRef.current += 1;
      if (gloveTimerRef.current) clearTimeout(gloveTimerRef.current);
      esp32Service.stopAllMotors();
    };
  }, []);

  const handleMountChange = (val) => {
    setMpuMountPosition(val);
    try {
      localStorage.setItem(MPU_MOUNT_STORAGE_KEY, val);
    } catch {
      // ignore storage quota errors
    }
  };

  // Reads real ESP32 /sensors endpoint without fabricating data
  const fetchLiveSensors = useCallback(async () => {
    if (demoMode) {
      setSensorSnapshot({
        live: false,
        tenRaw: Array(10).fill(null),
        channelCount: 0,
        mpu6050: { available: false, accel: null, gyro: null },
        error: 'Demo Simulation Mode active — switch to Hardware Mode and connect ESP32 for live /sensors readings.',
        updatedAt: null,
      });
      return null;
    }

    setIsPollingSensors(true);
    const res = await esp32Service.getSensorData();
    setIsPollingSensors(false);

    if (res?.error) {
      setSensorSnapshot({
        live: false,
        tenRaw: Array(10).fill(null),
        channelCount: 0,
        mpu6050: { available: false, accel: null, gyro: null },
        error: res.error,
        updatedAt: null,
      });
      return null;
    }

    const rawSource = Array.isArray(res.rawFlex10)
      ? res.rawFlex10
      : Array.isArray(res.rawFlex)
        ? res.rawFlex
        : Array.isArray(res.flexSensors)
          ? res.flexSensors
          : [];

    const tenRaw = mapRawReadingsToTenFingers(rawSource);
    const snapshot = {
      live: true,
      tenRaw,
      channelCount: rawSource.length,
      mpu6050: {
        available: Boolean(res.mpu6050?.available),
        accel: res.mpu6050?.available ? res.mpu6050.accel : null,
        gyro: res.mpu6050?.available ? res.mpu6050.gyro : null,
      },
      error: null,
      timestamp: Date.now(),
      updatedAt: new Date().toLocaleTimeString(),
    };
    setSensorSnapshot(snapshot);
    return snapshot;
  }, [demoMode]);

  useEffect(() => {
    if (!autoPollEnabled || demoMode) return undefined;
    fetchLiveSensors();
    const id = setInterval(() => {
      fetchLiveSensors();
    }, 850);
    return () => clearInterval(id);
  }, [autoPollEnabled, demoMode, fetchLiveSensors]);

  // Live comparison matrix updates dynamically whenever live sensor snapshot & calibration exist
  const liveNormalizedTen = normalizeTenFingers(sensorSnapshot.tenRaw, calibration);
  const activeComparisons = isRecognizing || recognitionOutcome.status !== 'WAITING'
    ? recognitionOutcome.comparisons
    : compareExpectedVsActualFingers(activeTemplate, liveNormalizedTen);
  const activeFeedback = isRecognizing || recognitionOutcome.status !== 'WAITING'
    ? recognitionOutcome.feedback
    : buildIndividualFingerFeedback({
        comparisons: activeComparisons,
        template: activeTemplate,
        calibration,
        hasSensorData: sensorSnapshot.live,
      });

  // --- Section D: Feel on Glove Handler ---
  const handleFeelOnGlove = async () => {
    if (!activeTemplate.braille?.brailleSupported) {
      setGloveTxStatus('Ready');
      setGloveAckText(`No standard single-cell Braille pattern mapped for "${targetChar}".`);
      return;
    }

    if (gloveTimerRef.current) {
      clearTimeout(gloveTimerRef.current);
      gloveTimerRef.current = null;
    }

    setGloveTxError(null);
    setGloveTxStatus('Sending Pattern');
    setGloveAckText('Transmitting pattern packet to ESP32...');

    const durationMs = userProfile.vibrationDurationMs || 1200;
    const res = await esp32Service.sendBraillePattern(expectedPattern, durationMs);

    if (!res?.success) {
      setGloveTxStatus('Connection Error');
      setGloveAckText('Hardware acknowledgement not received.');
      setGloveTxError(res?.error || 'Failed to communicate with ESP32 /braille endpoint.');
      return;
    }

    setGloveTxStatus('Vibration Active');
    setGloveAckText(
      res.mode === 'demo'
        ? `Demo mode active: virtual vibration for ${res.duration} ms.`
        : `ESP32 acknowledged /braille (${res.duration} ms pulse).`
    );

    gloveTimerRef.current = setTimeout(() => {
      setGloveTxStatus(res.mode === 'demo' ? 'Completed (Demo)' : 'Completed');
    }, Math.min(5000, Math.max(200, res.duration || durationMs)));
  };

  // --- Section G: Static & Dynamic Sensor-Based Gesture Recognition ---
  const handleStartRecognition = async () => {
    const token = recognitionRunRef.current + 1;
    recognitionRunRef.current = token;
    setIsRecognizing(true);
    setTimelineStage('reading');
    setRecognitionOutcome((prev) => ({
      ...prev,
      status: 'ANALYSING',
      message:
        activeTemplate.gestureType === 'dynamic'
          ? `Reading sequence frames for dynamic gesture "${targetChar}"...`
          : `Reading sensor frames for static gesture "${targetChar}"...`,
    }));

    if (demoMode) {
      setIsRecognizing(false);
      setTimelineStage('waiting');
      setRecognitionOutcome({
        status: 'SENSOR ERROR',
        detectedChar: null,
        matchScore: null,
        comparisons: compareExpectedVsActualFingers(activeTemplate, Array(10).fill(null)),
        feedback: { headline: 'Waiting for sensor readings.', items: [] },
        message: 'Demo Mode is enabled. Switch to Hardware Mode and connect your ESP32 glove for physical sensor recognition.',
      });
      return;
    }

    // Dynamic gestures require longer sequential capture than static hold gestures
    const sampleCount = activeTemplate.gestureType === 'dynamic' ? 10 : 5;
    const intervalMs = 150;
    const frames = [];

    for (let i = 0; i < sampleCount; i++) {
      if (recognitionRunRef.current !== token) return;
      const snap = await fetchLiveSensors();
      if (!snap) {
        setIsRecognizing(false);
        setTimelineStage('waiting');
        setRecognitionOutcome({
          status: 'SENSOR ERROR',
          detectedChar: null,
          matchScore: null,
          comparisons: compareExpectedVsActualFingers(activeTemplate, Array(10).fill(null)),
          feedback: { headline: 'Waiting for sensor readings.', items: [] },
          message: 'Required ESP32 sensor readings unavailable (/sensors failed).',
        });
        return;
      }
      frames.push({ tenRaw: snap.tenRaw, mpu: snap.mpu6050, timestamp: snap.timestamp || Date.now() });
      if (i < sampleCount - 1) {
        await new Promise((r) => setTimeout(r, intervalMs));
      }
    }

    if (recognitionRunRef.current !== token) return;
    setTimelineStage('fingers');
    await new Promise((r) => setTimeout(r, 140));
    if (recognitionRunRef.current !== token) return;

    setTimelineStage('movement');
    await new Promise((r) => setTimeout(r, 140));
    if (recognitionRunRef.current !== token) return;

    setTimelineStage('comparing');
    const result = recognizeGestureFromFrames({
      sampleFrames: frames,
      calibration,
      template: activeTemplate,
      allTemplates: templates,
    });

    if (recognitionRunRef.current !== token) return;
    setTimelineStage('verifying');

    const statusLabelMap = {
      correct: 'CORRECT',
      incorrect: 'INCORRECT',
      low_confidence: 'LOW CONFIDENCE',
      sensor_error: 'SENSOR ERROR',
    };

    setIsRecognizing(false);
    setRecognitionOutcome({
      status: statusLabelMap[result.status] || 'LOW CONFIDENCE',
      detectedChar: result.detectedChar,
      matchScore: result.matchScore,
      comparisons: result.comparisons,
      feedback: result.feedback,
      message: result.message,
    });

    if (result.status === 'correct' || result.status === 'incorrect') {
      await recordPracticeResult({
        character: targetChar,
        lessonId: activeTemplate.characterId,
        language: outputLanguage,
        accuracy: result.matchScore ?? 0,
        isFullyCorrect: result.status === 'correct',
        source: `hardware-${activeTemplate.gestureType}`,
      });
    }
  };

  const handleStopRecognition = () => {
    recognitionRunRef.current += 1;
    setIsRecognizing(false);
    setTimelineStage('waiting');
    setRecognitionOutcome((prev) => ({
      ...prev,
      status: prev.status === 'ANALYSING' ? 'WAITING' : prev.status,
      message: 'Recognition stopped by user.',
    }));
  };

  // Capture & save a verified reference template from actual connected ESP32 hardware
  const handleRecordReferenceTemplate = async () => {
    setCalibrationError(null);
    setCalibrationNotice(null);
    if (demoMode) {
      setCalibrationError('Switch to Hardware Mode and connect your ESP32 glove to record a character template.');
      return;
    }
    if (!calibration.isCalibrated) {
      setCalibrationError('Complete Straight & Bent Sensor Calibration (Section J) before recording character templates.');
      return;
    }

    setRecordingTemplate(true);
    const sampleCount = activeTemplate.gestureType === 'dynamic' ? 10 : 5;
    const frames = [];
    for (let i = 0; i < sampleCount; i++) {
      const snap = await fetchLiveSensors();
      if (!snap) {
        setRecordingTemplate(false);
        setCalibrationError('Could not capture live ESP32 /sensors readings to build template.');
        return;
      }
      frames.push({ tenRaw: snap.tenRaw, mpu: snap.mpu6050, timestamp: snap.timestamp || Date.now() });
      if (i < sampleCount - 1) await new Promise((r) => setTimeout(r, 140));
    }

    const updatedTemplate = buildVerifiedTemplateFromFrames({
      template: activeTemplate,
      sampleFrames: frames,
      calibration,
    });
    saveCharacterTemplateOverride(updatedTemplate);
    setTemplates((prev) =>
      prev.map((t) => (t.characterId === updatedTemplate.characterId ? updatedTemplate : t))
    );
    setRecordingTemplate(false);
    setCalibrationNotice(
      `Recorded verified sensor template for "${targetChar}" (${updatedTemplate.gestureType}).`
    );
  };

  // --- Section J: Calibration Handlers ---
  const handleStartCalibration = () => {
    setCalibrationNotice(null);
    setCalibrationError(null);
    setCalibrationDraft(createDefaultCalibration());
    setCalibrationStep(1);
  };

  const captureCalStep = async (step) => {
    setCalibrationError(null);
    setCalibrationNotice(null);
    setCalibrationBusy(true);
    const snap = await fetchLiveSensors();
    setCalibrationBusy(false);

    if (!snap) {
      setCalibrationError(
        demoMode
          ? 'Calibration requires Hardware Mode with a connected ESP32 returning live /sensors data.'
          : 'Failed to read ESP32 /sensors endpoint. Check Wi-Fi connection.'
      );
      return;
    }

    if (step === 1) {
      setCalibrationDraft((prev) => ({ ...prev, straightRaw: snap.tenRaw }));
      setCalibrationNotice('1. Straight finger baseline readings captured.');
      setCalibrationStep(2);
    } else if (step === 2) {
      setCalibrationDraft((prev) => {
        const polarity = prev.straightRaw.map((sRaw, idx) => detectSensorPolarity(sRaw, snap.tenRaw[idx]));
        return { ...prev, bentRaw: snap.tenRaw, polarity };
      });
      setCalibrationNotice('2. Bent finger reference readings captured (polarity auto-detected).');
      setCalibrationStep(3);
    } else if (step === 3) {
      if (!snap.mpu6050?.available || !snap.mpu6050?.gyro || !snap.mpu6050?.accel) {
        setCalibrationError('MPU6050 unavailable on ESP32 I2C bus. Cannot capture gyro bias without live MPU6050.');
        return;
      }
      setCalibrationDraft((prev) => ({
        ...prev,
        mpuBias: { ...snap.mpu6050.gyro },
        neutralAccel: { ...snap.mpu6050.accel },
        isCalibrated: true,
        calibratedAt: new Date().toISOString(),
      }));
      setCalibrationNotice('3. MPU6050 neutral orientation and gyro bias captured. Click Save Calibration.');
      setCalibrationStep(4);
    }
  };

  const handleSaveCalibration = async () => {
    const hasStraight = calibrationDraft.straightRaw.some((v) => v !== null);
    const hasBent = calibrationDraft.bentRaw.some((v) => v !== null);
    if (!hasStraight || !hasBent) {
      setCalibrationError('Record both Straight and Bent finger readings before saving calibration.');
      return;
    }

    const finalized = {
      ...calibrationDraft,
      polarity: calibrationDraft.straightRaw.map((s, idx) =>
        detectSensorPolarity(s, calibrationDraft.bentRaw[idx])
      ),
      isCalibrated: true,
      calibratedAt: new Date().toISOString(),
    };
    setCalibration(finalized);
    saveStoredCalibration(finalized);

    const sixMin = [1, 2, 3, 6, 7, 8].map((i) => finalized.straightRaw[i] ?? 0);
    const sixMax = [1, 2, 3, 6, 7, 8].map((i) => finalized.bentRaw[i] ?? 4095);
    fingerBrailleService.setCalibration({ min: sixMin, max: sixMax, thresholds: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5] });
    await registerDevice({ flexCalibration: fingerBrailleService.getCalibration() });

    setCalibrationNotice('Calibration saved cleanly and applied to normalization pipeline.');
    setCalibrationStep(0);
  };

  // --- Section L: Navigation Buttons ---
  const handleTryAgain = () => {
    setAttemptCount((prev) => (prev >= 3 ? 1 : prev + 1));
    resetRecognitionState(activeTemplate);
  };

  const handleNextCharacter = () => {
    setLessonIdx((prev) => (prev + 1) % templates.length);
  };

  const getComparisonBadgeStyle = (status) => {
    switch (status) {
      case 'MATCH':
        return 'bg-emerald-950/80 border-emerald-600 text-emerald-300';
      case 'TOO STRAIGHT':
      case 'TOO BENT':
      case 'INCORRECT POSITION':
        return 'bg-rose-950/80 border-rose-600 text-rose-300';
      case 'NOT REQUIRED':
        return 'bg-slate-900 border-slate-700 text-slate-400';
      default:
        return 'bg-slate-950 border-slate-800 text-amber-300';
    }
  };

  const renderExpectedHandColumn = (handLabel, handKey) => {
    const slots = TEN_FINGER_SLOTS.filter((s) => s.hand === handLabel);
    const handSpec = activeTemplate.fingerPositions?.[handKey] || {};
    return (
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Hand className="w-3.5 h-3.5 text-cyan-400" />
          <span>{handLabel.toUpperCase()} HAND</span>
        </div>

        <div className="space-y-1.5">
          {slots.map((slot) => {
            const spec = handSpec[slot.key] || { state: 'reference_pending', minBend: null, maxBend: null };
            const stateLabel = FINGER_STATE_LABELS[spec.state] || spec.state;
            const hasRange = spec.minBend !== null && spec.maxBend !== null;
            const barWidth =
              spec.state === 'fully_bent'
                ? 90
                : spec.state === 'curved'
                  ? 72
                  : spec.state === 'partially_bent'
                    ? 55
                    : spec.state === 'relaxed'
                      ? 30
                      : spec.state === 'fully_extended'
                        ? 10
                        : 0;

            return (
              <div
                key={slot.id}
                className="p-2 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-slate-100">{slot.finger} Finger</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      spec.state === 'reference_pending'
                        ? 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                        : spec.state === 'not_required'
                          ? 'bg-slate-950 border-slate-800 text-slate-400'
                          : 'bg-cyan-950/70 border-cyan-600/50 text-cyan-300'
                    }`}
                  >
                    {stateLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Target Range:</span>
                  <span className={hasRange ? 'text-cyan-300 font-bold' : 'text-slate-500'}>
                    {hasRange ? `${spec.minBend}% – ${spec.maxBend}%` : 'Calibration required'}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all ${
                      hasRange ? 'bg-gradient-to-r from-cyan-500 to-blue-500' : 'bg-slate-700'
                    }`}
                    style={{ width: `${hasRange ? Math.round((spec.minBend + spec.maxBend) / 2) : barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderLiveFlexGroup = (handLabel, startIdx, endIdx) => {
    const slots = TEN_FINGER_SLOTS.slice(startIdx, endIdx);
    return (
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>{handLabel}</span>
          <span className="font-mono text-slate-500">
            {sensorSnapshot.live ? 'LIVE' : demoMode ? 'DEMO' : 'OFFLINE'}
          </span>
        </div>

        <div className="space-y-1.5">
          {slots.map((slot, offset) => {
            const idx = startIdx + offset;
            const rawVal = sensorSnapshot.tenRaw[idx];
            const pctVal = liveNormalizedTen[idx];
            const isSixChUnmapped = slot.dot === null && sensorSnapshot.live && sensorSnapshot.channelCount < 10;

            return (
              <div
                key={slot.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800/80 text-[11px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-slate-950 border border-slate-800 text-[10px] font-mono font-bold text-cyan-400 flex items-center justify-center shrink-0">
                    {slot.short}
                  </span>
                  <span className="font-semibold text-slate-200 truncate">{slot.finger}</span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[10px] shrink-0">
                  <span className="text-slate-400">
                    {rawVal !== null ? `Raw:${rawVal}` : isSixChUnmapped ? 'No Ch' : '—'}
                  </span>
                  <span className={`min-w-[36px] text-right font-bold ${pctVal !== null ? 'text-cyan-300' : 'text-slate-500'}`}>
                    {pctVal !== null ? `${pctVal}%` : isSixChUnmapped ? 'N/A' : rawVal !== null ? 'Uncal' : '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="max-w-xl mx-auto w-full px-3 pt-1 pb-28 space-y-4 overflow-x-hidden"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* SECTION A – HEADER AND LESSON INFORMATION */}
      <header className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateTo('finger_braille_training')}
            aria-label="Back to Training Module"
            className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center min-w-0 flex-1 px-1">
            <h1 className="text-base font-black text-slate-100 leading-tight truncate">
              Practice Mode
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Learn Braille. Practice the Gesture.
            </p>
          </div>

          <div className="shrink-0">
            <label htmlFor="practice-header-lang" className="sr-only">
              Language Selector
            </label>
            <select
              id="practice-header-lang"
              value={outputLanguage}
              onChange={(e) => setOutputLanguage(e.target.value)}
              className="px-2.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-cyan-300 text-[11px] font-bold focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {SUPPORTED_OUTPUT_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="font-bold text-slate-200">
              Lesson {lessonIdx + 1} of {templates.length} <span className="text-slate-500">•</span>{' '}
              <span className="text-cyan-300">Character: {targetChar}</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Select Character"
                value={lessonIdx}
                onChange={(e) => setLessonIdx(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-[11px] font-bold focus:outline-none"
              >
                {templates.map((tpl, idx) => (
                  <option key={tpl.characterId} value={idx}>
                    {tpl.character} ({tpl.gestureType === 'dynamic' ? 'Dyn' : 'Stat'})
                  </option>
                ))}
              </select>
              <span className="font-mono font-bold text-cyan-400">{progressPercent}%</span>
            </div>
          </div>

          <div className="w-full h-2 bg-slate-950 rounded-full border border-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      {/* SECTION B – TARGET CHARACTER AND GESTURE REFERENCE */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="grid grid-cols-1 min-[440px]:grid-cols-3 gap-3 items-center">
          {/* Left: Character & Badges */}
          <div className="space-y-1.5">
            <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-purple-300 bg-purple-950 border border-purple-800 px-2 py-0.5 rounded-full">
              TARGET CHARACTER
            </span>
            <div className="text-5xl font-black text-slate-100 leading-none pt-0.5">
              {targetChar}
            </div>
            <div className="text-[11px] text-slate-400">
              Character: <span className="font-bold text-slate-200">{targetChar}</span>
            </div>
            <span
              className={`inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                activeTemplate.gestureType === 'dynamic'
                  ? 'bg-purple-950/80 border-purple-600 text-purple-300'
                  : 'bg-cyan-950/80 border-cyan-600 text-cyan-300'
              }`}
            >
              Gesture Type: {activeTemplate.gestureType === 'dynamic' ? 'DYNAMIC' : 'STATIC'}
            </span>
          </div>

          {/* Middle: Gesture Illustration / Chart Placeholder */}
          <div>
            <GestureReferenceCard
              targetChar={targetChar}
              targetDots={targetDots}
              gestureType={activeTemplate.gestureType}
              referenceAsset={activeTemplate.referenceAsset}
              verified={activeTemplate.verified}
              compact={true}
            />
          </div>

          {/* Right: Braille & Language Details */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-1 text-slate-300">
              <span className="flex items-center gap-1 text-slate-400">
                <Globe className="w-3 h-3 text-blue-400" /> Language
              </span>
              <span className="font-bold truncate">{langMeta.name}</span>
            </div>
            <div className="flex items-center justify-between gap-1 text-slate-300">
              <span className="flex items-center gap-1 text-slate-400">
                <BookOpen className="w-3 h-3 text-cyan-400" /> Braille
              </span>
              <span className="font-mono text-cyan-300 font-bold text-[10px]">
                {activeTemplate.braille?.brailleSupported
                  ? allDotGroups.map((g) => `Dot ${g.join(',')}`).join(' + ')
                  : 'Unmapped'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 text-slate-300">
              <span className="text-slate-400">Template</span>
              <span
                className={`font-mono text-[10px] font-bold ${
                  activeTemplate.verified ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {activeTemplate.verified ? 'Verified' : 'Unverified'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C – EXPECTED FINGER POSITION GUIDE */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              EXPECTED FINGER POSITIONS
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Target hand posture for &quot;{targetChar}&quot; ({activeTemplate.gestureType})
            </p>
          </div>
          {!activeTemplate.verified && (
            <button
              type="button"
              disabled={recordingTemplate}
              onClick={handleRecordReferenceTemplate}
              className="px-2.5 py-1.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-600/50 text-cyan-200 text-[10px] font-bold cursor-pointer disabled:opacity-50"
            >
              {recordingTemplate ? 'Recording...' : 'Record Template from Glove'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 min-[540px]:grid-cols-2 gap-3">
          {renderExpectedHandColumn('Left', 'left')}
          {renderExpectedHandColumn('Right', 'right')}
        </div>

        {!activeTemplate.verified && (
          <p className="text-[10px] text-amber-300 leading-snug px-1">
            Note: Verified finger angles for &quot;{targetChar}&quot; are not bundled yet. Connect ESP32 hardware, calibrate sensors below, and click &quot;Record Template from Glove&quot; to store this character&apos;s reference ranges.
          </p>
        )}
      </section>

      {/* SECTION D – BRAILLE PATTERN AND VIBRATION */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            BRAILLE PATTERN &amp; VIBRATION
          </h2>
          <span className="text-[10px] font-mono text-cyan-400">
            {activeTemplate.braille?.brailleSupported
              ? `Char "${targetChar}" • Dots ${targetDots.join(', ') || 'None'}`
              : `Char "${targetChar}" • Unmapped in Grade 1`}
          </span>
        </div>

        <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-4 items-center">
          <div className="flex flex-col items-center gap-2">
            <BrailleDotDisplay pattern={expectedPattern} size="medium" />
            {allDotGroups.length > 1 && (
              <div className="text-[10px] font-mono text-cyan-300 text-center">
                Digraph sequence: {allDotGroups.map((d) => `[${d.join(',')}]`).join(' → ')}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              FINGER-TO-MOTOR MAPPING
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {FINGER_MAPPING.map((m) => {
                const isActive = Boolean(expectedPattern[m.dot - 1]);
                return (
                  <div
                    key={m.dot}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between ${
                      isActive
                        ? 'bg-cyan-950/70 border-cyan-500/60 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span>
                      {m.dot} – {m.hand} {m.finger.replace(' Finger', '')}
                    </span>
                    <span className="font-mono text-[10px]">{m.motor}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFeelOnGlove}
          disabled={gloveTxStatus === 'Sending Pattern' || !activeTemplate.braille?.brailleSupported}
          className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-40"
        >
          <Zap className="w-4 h-4 shrink-0" />
          <span>FEEL ON GLOVE</span>
        </button>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-2.5 space-y-1 text-[10px] font-mono">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Transmission:</span>
            <span
              className={
                gloveTxStatus === 'Connection Error'
                  ? 'text-rose-400 font-bold'
                  : gloveTxStatus === 'Vibration Active'
                    ? 'text-cyan-300 font-bold animate-pulse'
                    : gloveTxStatus.startsWith('Completed')
                      ? 'text-emerald-400 font-bold'
                      : 'text-slate-200 font-bold'
              }
            >
              {gloveTxStatus}
            </span>
          </div>
          <div className="text-slate-400 truncate">{gloveAckText}</div>
          {gloveTxError && (
            <div className="text-rose-300 flex items-center gap-1 pt-0.5">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span>{gloveTxError}</span>
            </div>
          )}
        </div>
      </section>

      {/* SECTION E – LIVE SENSOR MONITORING */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>LIVE SENSOR MONITORING</span>
          </h2>

          <div className="flex items-center gap-1.5">
            <span
              className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${
                sensorSnapshot.live
                  ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
                  : demoMode
                    ? 'bg-amber-950 border-amber-700 text-amber-300'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
              }`}
            >
              {sensorSnapshot.live ? 'LIVE' : demoMode ? 'DEMO' : 'OFFLINE'}
            </span>
            <button
              type="button"
              onClick={fetchLiveSensors}
              disabled={isPollingSensors}
              aria-label="Refresh Live Sensors"
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPollingSensors ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800">
          <span className="text-slate-300 font-semibold">Live ESP32 Sensor Polling</span>
          <button
            type="button"
            onClick={() => setAutoPollEnabled((prev) => !prev)}
            disabled={demoMode}
            className={`px-3 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer disabled:opacity-40 ${
              autoPollEnabled && !demoMode
                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                : 'bg-slate-900 text-slate-400 border-slate-700'
            }`}
          >
            {autoPollEnabled && !demoMode ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* A. Flex Sensor Monitoring */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            A. FLEX SENSOR MONITORING (10 SENSORS)
          </div>
          <div className="grid grid-cols-1 min-[540px]:grid-cols-2 gap-3">
            {renderLiveFlexGroup('LEFT HAND', 0, 5)}
            {renderLiveFlexGroup('RIGHT HAND', 5, 10)}
          </div>
        </div>

        {/* B. MPU6050 Monitoring */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-purple-400" />
              <span>B. MPU6050 MONITORING</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {sensorSnapshot.mpu6050.available ? 'Connected' : 'Unavailable'}
            </span>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <label htmlFor="mpu-mount-config" className="text-slate-400 font-semibold">
                Mounting Position:
              </label>
              <select
                id="mpu-mount-config"
                value={mpuMountPosition}
                onChange={(e) => handleMountChange(e.target.value)}
                className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-[10px] font-semibold focus:outline-none"
              >
                {MPU_MOUNT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 font-bold">ACCELEROMETER (m/s²)</div>
                <div>X: {sensorSnapshot.mpu6050.accel ? sensorSnapshot.mpu6050.accel.x : '—'}</div>
                <div>Y: {sensorSnapshot.mpu6050.accel ? sensorSnapshot.mpu6050.accel.y : '—'}</div>
                <div>Z: {sensorSnapshot.mpu6050.accel ? sensorSnapshot.mpu6050.accel.z : '—'}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 font-bold">GYROSCOPE (°/s)</div>
                <div>X: {sensorSnapshot.mpu6050.gyro ? sensorSnapshot.mpu6050.gyro.x : '—'}</div>
                <div>Y: {sensorSnapshot.mpu6050.gyro ? sensorSnapshot.mpu6050.gyro.y : '—'}</div>
                <div>Z: {sensorSnapshot.mpu6050.gyro ? sensorSnapshot.mpu6050.gyro.z : '—'}</div>
              </div>
            </div>
          </div>

          {sensorSnapshot.error && (
            <p className="text-[10px] text-amber-300 leading-snug px-1">
              {sensorSnapshot.error}
            </p>
          )}
        </div>
      </section>

      {/* SECTION F – EXPECTED VS ACTUAL FINGER POSITION */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            EXPECTED VS YOUR FINGER POSITION
          </h2>
          <span className="text-[10px] font-mono text-cyan-400">10-Finger Check</span>
        </div>

        <div className="grid grid-cols-12 gap-1 px-2 text-[9px] font-bold uppercase tracking-wider text-slate-400">
          <div className="col-span-4">Finger</div>
          <div className="col-span-3">Expected</div>
          <div className="col-span-2 text-right">Actual</div>
          <div className="col-span-3 text-right">Status</div>
        </div>

        <div className="space-y-1.5">
          {activeComparisons.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-12 gap-1 items-center px-2.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-[10px]"
            >
              <div className="col-span-4 font-bold text-slate-100 truncate">
                {row.hand[0]} {row.finger}
              </div>

              <div className="col-span-3 min-w-0">
                <div className="text-slate-300 truncate">{row.expectedLabel}</div>
                <div className="text-[9px] font-mono text-slate-500">{row.expectedRangeText}</div>
              </div>

              <div className="col-span-2 text-right font-mono font-bold text-cyan-300">
                {row.actualPct !== null ? `${row.actualPct}%` : '—'}
              </div>

              <div className="col-span-3 flex justify-end">
                <span
                  className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border text-center leading-tight ${getComparisonBadgeStyle(
                    row.status
                  )}`}
                >
                  {row.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION G – GESTURE RECOGNITION */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-purple-400" />
            <span>GESTURE RECOGNITION</span>
          </h2>
          <span className="text-[10px] font-mono text-purple-300 uppercase">
            {activeTemplate.gestureType} Mode
          </span>
        </div>

        <div className="grid grid-cols-1 min-[540px]:grid-cols-2 gap-3 items-stretch">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 flex flex-col justify-between space-y-2.5">
            <GestureReferenceCard
              targetChar={targetChar}
              targetDots={targetDots}
              gestureType={activeTemplate.gestureType}
              referenceAsset={activeTemplate.referenceAsset}
              verified={activeTemplate.verified}
              compact={true}
            />

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleStartRecognition}
                disabled={isRecognizing}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isRecognizing ? 'ANALYSING...' : 'START RECOGNITION'}</span>
              </button>

              <button
                type="button"
                onClick={handleStopRecognition}
                disabled={!isRecognizing}
                className="w-full min-h-[42px] py-2 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5 shrink-0" />
                <span>STOP RECOGNITION</span>
              </button>
            </div>
          </div>

          {/* 6-Stage Recognition Timeline */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Recognition Timeline
            </div>
            {RECOGNITION_TIMELINE.map((step, idx) => {
              const activeIdx = RECOGNITION_TIMELINE.findIndex((s) => s.id === timelineStage);
              const isCompleted =
                ['CORRECT', 'INCORRECT'].includes(recognitionOutcome.status) ||
                (isRecognizing && activeIdx > idx);
              const isCurrent = isRecognizing && timelineStage === step.id;
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] transition-all ${
                    isCurrent
                      ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 font-bold'
                      : isCompleted
                        ? 'bg-emerald-950/40 border-emerald-700/70 text-emerald-300'
                        : 'bg-slate-900/60 border-slate-800 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION H – INDIVIDUAL FINGER CORRECTION FEEDBACK */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <span>INDIVIDUAL FINGER FEEDBACK</span>
          </h2>
          <span className="text-[10px] font-mono text-slate-400">Target: {targetChar}</span>
        </div>

        <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-800/60 text-xs font-semibold text-cyan-100">
          {activeFeedback.headline}
        </div>

        {activeFeedback.items.length > 0 && (
          <div className="space-y-1.5">
            {activeFeedback.items.map((item) => (
              <div
                key={item.fingerId}
                className="px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-200 text-[11px]"
              >
                {item.text}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION I – RECOGNITION RESULT */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            RECOGNITION RESULT
          </h2>
          <span className="text-[10px] font-mono text-slate-400">Attempt {attemptCount}</span>
        </div>

        <div className="grid grid-cols-2 min-[460px]:grid-cols-5 gap-2 text-center">
          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-400">Expected</div>
            <div className="text-lg font-black text-cyan-300 mt-0.5">{targetChar}</div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-400">Detected</div>
            <div className="text-lg font-black text-slate-100 mt-0.5">
              {recognitionOutcome.detectedChar || '—'}
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-400">Match Score</div>
            <div className="text-lg font-black font-mono text-purple-300 mt-0.5">
              {recognitionOutcome.matchScore !== null ? `${recognitionOutcome.matchScore}%` : '—'}
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-400">Status</div>
            <div
              className={`text-[11px] font-black mt-1.5 ${
                recognitionOutcome.status === 'CORRECT'
                  ? 'text-emerald-400'
                  : recognitionOutcome.status === 'INCORRECT'
                    ? 'text-rose-400'
                    : recognitionOutcome.status === 'ANALYSING'
                      ? 'text-cyan-300'
                      : recognitionOutcome.status === 'LOW CONFIDENCE' || recognitionOutcome.status === 'SENSOR ERROR'
                        ? 'text-amber-300'
                        : 'text-slate-400'
              }`}
            >
              {recognitionOutcome.status}
            </div>
          </div>

          <div className="col-span-2 min-[460px]:col-span-1 p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-[10px] text-slate-400">Attempt</div>
            <div className="text-lg font-black font-mono text-slate-200 mt-0.5">
              {attemptCount}
            </div>
          </div>
        </div>

        <div
          className={`p-3 rounded-2xl border text-xs flex items-start gap-2 ${
            recognitionOutcome.status === 'CORRECT'
              ? 'bg-emerald-950/70 border-emerald-600 text-emerald-200'
              : recognitionOutcome.status === 'INCORRECT'
                ? 'bg-rose-950/70 border-rose-600 text-rose-200'
                : recognitionOutcome.status === 'SENSOR ERROR' || recognitionOutcome.status === 'LOW CONFIDENCE'
                  ? 'bg-amber-950/60 border-amber-700 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
          }`}
        >
          {recognitionOutcome.status === 'CORRECT' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : recognitionOutcome.status === 'INCORRECT' ? (
            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : recognitionOutcome.status === 'SENSOR ERROR' || recognitionOutcome.status === 'LOW CONFIDENCE' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{recognitionOutcome.message}</span>
        </div>
      </section>

      {/* SECTION J – SENSOR CALIBRATION */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3.5">
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>SENSOR CALIBRATION</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Individual straight, bent, reversed-polarity &amp; MPU6050 neutral orientation calibration.
            </p>
          </div>
          <span
            className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border shrink-0 ${
              calibration.isCalibrated
                ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                : 'bg-amber-950/70 border-amber-700 text-amber-300'
            }`}
          >
            {calibration.isCalibrated ? 'Calibrated' : 'Uncalibrated'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleStartCalibration}
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-[11px] font-bold cursor-pointer active:scale-95 transition-all"
          >
            {calibrationStep > 0 ? 'Restart Calibration' : 'Start Calibration'}
          </button>

          <button
            type="button"
            onClick={handleSaveCalibration}
            disabled={
              calibrationStep < 4 &&
              !(calibrationDraft.straightRaw.some((v) => v !== null) && calibrationDraft.bentRaw.some((v) => v !== null))
            }
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-[11px] font-extrabold cursor-pointer active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-1"
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span>Save Calibration</span>
          </button>
        </div>

        <div className="space-y-2">
          {[
            { step: 1, title: '1. Straight Finger Calibration', desc: 'Keep all fingers straight to capture relaxed baseline.' },
            { step: 2, title: '2. Bent Finger Calibration', desc: 'Bend fingers firmly (handles normal or reversed polarity).' },
            { step: 3, title: '3. MPU6050 Neutral Orientation Calibration', desc: 'Hold steady in neutral hand pose to record gyro bias.' },
          ].map((item) => {
            const active = calibrationStep === item.step;
            const done =
              calibrationStep > item.step ||
              (item.step === 1 && calibrationDraft.straightRaw.some((v) => v !== null)) ||
              (item.step === 2 && calibrationDraft.bentRaw.some((v) => v !== null)) ||
              (item.step === 3 && Boolean(calibrationDraft.mpuBias));
            return (
              <div
                key={item.step}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-100'
                    : done
                      ? 'bg-emerald-950/30 border-emerald-700/60 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate">{item.title}</div>
                  <div className="text-[10px] opacity-80">{item.desc}</div>
                </div>
                <button
                  type="button"
                  disabled={calibrationBusy}
                  onClick={() => captureCalStep(item.step)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/50 text-cyan-300 text-[10px] font-bold shrink-0 cursor-pointer disabled:opacity-40"
                >
                  {calibrationBusy && active ? 'Reading...' : done ? 'Recapture' : 'Capture'}
                </button>
              </div>
            );
          })}
        </div>

        {calibrationNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-200 text-[11px]">
            {calibrationNotice}
          </div>
        )}
        {calibrationError && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 text-[11px]">
            {calibrationError}
          </div>
        )}
      </section>

      {/* Expandable Reference Gesture & Finger Guide Drawer */}
      {showGestureDrawer && (
        <section className="rounded-3xl bg-slate-900/90 border border-cyan-500/40 p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Reference Guide: &quot;{targetChar}&quot;
            </span>
            <button
              type="button"
              onClick={() => setShowGestureDrawer(false)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <GestureReferenceCard
            targetChar={targetChar}
            targetDots={targetDots}
            gestureType={activeTemplate.gestureType}
            referenceAsset={activeTemplate.referenceAsset}
            verified={activeTemplate.verified}
          />
          <div className="text-[11px] text-slate-300">
            Braille Pattern:{' '}
            <span className="font-mono text-cyan-300 font-bold">
              {allDotGroups.length ? allDotGroups.map((g) => `Dot ${g.join(',')}`).join(' + ') : 'Unmapped'}
            </span>
          </div>
        </section>
      )}

      {/* SECTION L – PRACTICE NAVIGATION */}
      <section className="grid grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleTryAgain}
          className="min-h-[48px] py-3 px-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Try Again</span>
        </button>

        <button
          type="button"
          onClick={() => setShowGestureDrawer((prev) => !prev)}
          className="min-h-[48px] py-3 px-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>Show Gesture</span>
        </button>

        <button
          type="button"
          onClick={handleNextCharacter}
          className="min-h-[48px] py-3 px-2 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
        >
          <span>Next Character</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </section>
    </div>
  );
};

export default PracticeModeScreen;
