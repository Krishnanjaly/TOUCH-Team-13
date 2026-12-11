import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import speechService from '../services/SpeechService';
import aiMessageService from '../services/AIMessageService';
import brailleService from '../services/BrailleService';
import nodeMCUService from '../services/NodeMCUService';
import languageService, { SUPPORTED_OUTPUT_LANGUAGES } from '../services/LanguageService';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import {
  Radio,
  Play,
  Pause,
  Square,
  RotateCcw,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Mic,
  Sparkles,
  Binary,
  Send,
  AlertCircle,
  Clock,
} from 'lucide-react';

const CommunicationScreen = () => {
  const {
    navigateTo,
    userProfile,
    deviceState,
    demoMode,
    communicationHistory,
    saveCommunicationSession,
  } = useApp();

  const [stage, setStage] = useState('ready'); // ready | listening | simplifying | encoded | playing | completed | error
  const [speechProvider, setSpeechProvider] = useState('auto');
  const [outputLanguage, setOutputLanguage] = useState(userProfile.preferredOutputLang || 'ml');

  const [transcript, setTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('auto');
  const [simplifiedText, setSimplifiedText] = useState('');
  const [aiMeta, setAiMeta] = useState({ modelUsed: '', isSimulated: false });
  const [encodedResult, setEncodedResult] = useState(null);
  const [activeCellIdx, setActiveCellIdx] = useState(0);
  const [seqState, setSeqState] = useState({ isPlaying: false, isPaused: false });
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    setOutputLanguage(userProfile.preferredOutputLang || 'ml');
  }, [userProfile.preferredOutputLang]);

  useEffect(() => {
    const unsub = nodeMCUService.subscribeSequence((snap) => {
      setSeqState({ isPlaying: snap.isPlaying, isPaused: snap.isPaused });
      if (snap.isPlaying) {
        setActiveCellIdx(snap.currentIndex);
      }
    });
    return () => {
      unsub();
      if (speechService.isListening) speechService.stopListening();
      nodeMCUService.stopSequence();
    };
  }, []);

  const stepIndex = (() => {
    switch (stage) {
      case 'listening': return 1;
      case 'simplifying': return 4;
      case 'encoded': return 6;
      case 'playing': return 7;
      case 'completed': return 8;
      default: return -1;
    }
  })();

  const STEPS = [
    { id: 1, label: 'Proximity Check (Optional IR)', sub: deviceState.irPersonDetected ? 'IR Proximity Triggered' : 'Manual Start by User', icon: Radio },
    { id: 2, label: 'Microphone Consent & Capture', sub: stage === 'listening' ? 'Recording Active' : 'Real Speech Capture', icon: Mic },
    { id: 3, label: 'Speech-to-Text & Language Detection', sub: detectedLanguage !== 'auto' ? `Detected: ${languageService.getLanguageLabel(detectedLanguage)}` : 'Multilingual ASR', icon: CheckCircle2 },
    { id: 4, label: 'AI Message Simplification', sub: aiMeta.modelUsed || 'LLM Context Preservation', icon: Sparkles },
    { id: 5, label: 'Verified Braille Encoding', sub: `${outputLanguage === 'en' ? 'English' : 'Bharati'} 6-Dot Code`, icon: Binary },
    { id: 6, label: 'NodeMCU Glove Check & Transmit', sub: deviceState.connected ? `Connected (${deviceState.ipAddress})` : 'Check Connection', icon: Send },
    { id: 7, label: 'Sequential 6-Motor Tactile Output', sub: 'Pause / Replay / Stop Enabled', icon: Radio },
  ];

  const handleStartPipeline = async () => {
    setErrorMessage(null);
    setSimplifiedText('');
    setEncodedResult(null);
    setActiveCellIdx(0);

    try {
      setStage('listening');
      const res = await speechService.startListening({
        lang: userProfile.preferredInputLang || 'auto',
        provider: speechProvider,
        onUpdate: (data) => {
          if (data.text !== undefined) setTranscript(data.text);
          if (data.detectedLanguage) setDetectedLanguage(data.detectedLanguage);
          if (data.status === 'error') {
            setErrorMessage(data.error);
            setStage('error');
          }
        },
      });

      // If demo simulation finished synchronously with text, advance immediately
      if (speechProvider === 'demo' && res?.text) {
        await runProcessingAndPlayback(res.text, res.detectedLanguage || 'en');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Microphone capture failed.');
      setStage('error');
    }
  };

  const handleStopSpeechAndProcess = async () => {
    try {
      setStage('simplifying');
      const res = await speechService.stopListening();
      const textToProcess = (res?.text || transcript || '').trim();
      const srcLang = res?.detectedLanguage || languageService.detectLanguage(textToProcess);
      setTranscript(textToProcess);
      setDetectedLanguage(srcLang);

      if (!textToProcess) {
        setErrorMessage('No speech text was captured. Type text manually or try speaking again.');
        setStage('error');
        return;
      }

      await runProcessingAndPlayback(textToProcess, srcLang);
    } catch (err) {
      setErrorMessage(err.message || 'Speech processing failed.');
      setStage('error');
    }
  };

  const runProcessingAndPlayback = async (rawText, srcLang) => {
    setStage('simplifying');
    setErrorMessage(null);

    try {
      const aiRes = await aiMessageService.simplifyMessage(rawText, outputLanguage, {
        sourceLanguage: srcLang,
        allowDemoFallback: demoMode,
      });
      setSimplifiedText(aiRes.simplified);
      setAiMeta({ modelUsed: aiRes.modelUsed, isSimulated: Boolean(aiRes.isSimulated) });

      const system = outputLanguage === 'en' ? 'english' : (userProfile.brailleSystem || 'bharati');
      const encoded = brailleService.encodeText(aiRes.simplified, { system, language: outputLanguage });
      setEncodedResult(encoded);
      setStage('encoded');

      if (!deviceState.connected && !demoMode) {
        setErrorMessage('NodeMCU glove is disconnected in Hardware Mode. Connect in Glove Connection screen before transmitting.');
        setStage('error');
        return;
      }

      if (encoded.cells.length > 0) {
        setStage('playing');
        const playRes = await nodeMCUService.playBrailleSequence(encoded.cells, {
          vibrationDurationMs: userProfile.vibrationDurationMs || 1200,
          characterPauseMs: userProfile.characterPauseMs || 450,
          speedMultiplier: userProfile.readingSpeedMultiplier || 1.0,
          onCellChange: (idx) => setActiveCellIdx(idx),
        });

        if (playRes.success) {
          setStage('completed');
          await saveCommunicationSession({
            originalText: rawText,
            simplifiedText: aiRes.simplified,
            sourceLanguage: srcLang,
            outputLanguage,
            brailleSystem: system,
            cellCount: encoded.cells.length,
            transmittedToHardware: !demoMode,
          });
        } else if (playRes.stopped) {
          setStage('encoded');
        } else {
          setErrorMessage(playRes.error || 'Motor transmission failed.');
          setStage('error');
        }
      }
    } catch (err) {
      setErrorMessage(err.message || 'AI simplification failed.');
      setStage('error');
    }
  };

  const activeCell = encodedResult?.cells?.[activeCellIdx] || null;

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Radio className="w-6 h-6 text-cyan-400" />
          <span>TOUCH End-to-End Communication Pipeline</span>
        </h2>
        <p className="text-xs text-slate-400">
          Speech capture → Language detection → AI simplification → Verified Braille → NodeMCU 6-motor tactile output.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-2xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="comm-speech-mode" className="block font-bold text-slate-400 uppercase mb-1">
              Speech Input Engine
            </label>
            <select
              id="comm-speech-mode"
              value={speechProvider}
              onChange={(e) => setSpeechProvider(e.target.value)}
              disabled={stage === 'listening' || stage === 'playing'}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 font-semibold"
            >
              <option value="auto">Real Microphone (Auto STT)</option>
              <option value="webspeech">Browser Web Speech API</option>
              <option value="backend">Backend Whisper / Sarvam / AI4Bharat</option>
              {demoMode && <option value="demo">Demo Simulation (Sample Speech)</option>}
            </select>
          </div>

          <div>
            <label htmlFor="comm-output-lang" className="block font-bold text-slate-400 uppercase mb-1">
              Output Braille Language
            </label>
            <select
              id="comm-output-lang"
              value={outputLanguage}
              onChange={(e) => setOutputLanguage(e.target.value)}
              disabled={stage === 'listening' || stage === 'playing'}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 font-semibold"
            >
              {SUPPORTED_OUTPUT_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-1">
          {stage !== 'listening' ? (
            <button
              onClick={handleStartPipeline}
              disabled={stage === 'simplifying' || stage === 'playing'}
              className="w-full sm:w-auto flex-1 py-4 px-8 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-base shadow-2xl flex items-center justify-center gap-3 cursor-pointer disabled:opacity-40"
            >
              {stage === 'simplifying' ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>PROCESSING MESSAGE...</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  <span>START COMMUNICATION</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleStopSpeechAndProcess}
              className="w-full sm:w-auto flex-1 py-4 px-8 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-extrabold text-base shadow-2xl flex items-center justify-center gap-3 cursor-pointer"
            >
              <Square className="w-5 h-5 fill-current" />
              <span>STOP RECORDING & DELIVER TACTILE BRAILLE</span>
            </button>
          )}
        </div>

        {/* Editable Transcript Box */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>CAPTURED / MANUAL TRANSCRIPT</span>
            <span>{stage === 'listening' ? '● MIC RECORDING' : stage.toUpperCase()}</span>
          </div>
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Speak after clicking Start Communication, or enter text here and click Process Text..."
            className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500"
          />
          {transcript.trim() && stage !== 'listening' && stage !== 'playing' && (
            <div className="flex justify-end">
              <button
                onClick={() =>
                  runProcessingAndPlayback(transcript.trim(), languageService.detectLanguage(transcript))
                }
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                Process Current Text → Glove
              </button>
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Active Simplified Message + Tactile Playback Controls */}
      {(simplifiedText || encodedResult) && (
        <div className="bg-slate-900/70 border border-cyan-500/30 p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-bold uppercase text-cyan-300">
              Simplified Tactile Message ({outputLanguage.toUpperCase()})
            </span>
            {aiMeta.isSimulated && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 border border-amber-700 text-amber-300 font-mono">
                Demo Fallback (LLM Key Unconfigured)
              </span>
            )}
          </div>
          <div className="text-lg font-bold text-slate-100">{simplifiedText}</div>

          {activeCell && (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <BrailleDotDisplay pattern={activeCell.pattern} size="small" />
              <div className="flex-1 space-y-2">
                <div className="text-sm font-mono text-cyan-300">
                  Cell {activeCellIdx + 1}/{encodedResult.cells.length}: "{activeCell.char}" {activeCell.unicode}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => (seqState.isPaused ? nodeMCUService.resumeSequence() : nodeMCUService.pauseSequence())}
                    disabled={!seqState.isPlaying}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    {seqState.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{seqState.isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    onClick={() => nodeMCUService.sendBraillePattern(activeCell.pattern, userProfile.vibrationDurationMs || 1200)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Cell</span>
                  </button>
                  <button
                    onClick={() => nodeMCUService.stopSequence()}
                    className="px-3 py-2 rounded-xl bg-rose-950 border border-rose-800 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pipeline Status Steps */}
      <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Execution Status</span>
        </h3>
        <div className="space-y-2.5">
          {STEPS.map((step, idx) => {
            const isDone = stage === 'completed' || stepIndex > idx;
            const isCurrent = stepIndex === idx && stage !== 'completed' && stage !== 'error';
            return (
              <div
                key={step.id}
                className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                  isDone
                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                    : isCurrent
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                }`}
              >
                <div>
                  <div className="font-bold">{step.id}. {step.label}</div>
                  <div className="text-[11px] opacity-80">{step.sub}</div>
                </div>
                <span className="font-mono text-[10px]">
                  {isDone ? 'DONE ✓' : isCurrent ? 'ACTIVE...' : 'READY'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage Screens & Recent History */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => navigateTo('live_speech')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
        >
          <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
            <span>Live Speech Screen</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Detailed mic & ASR controls</p>
        </button>

        <button
          onClick={() => navigateTo('message_processing', { rawText: transcript })}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
        >
          <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
            <span>AI Simplification</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Edit original & simplified text</p>
        </button>

        <button
          onClick={() => navigateTo('braille_output', { text: simplifiedText || transcript, outputLanguage })}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
        >
          <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
            <span>Braille Glove Output</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Cell slider & speed controls</p>
        </button>
      </div>

      {communicationHistory.length > 0 && (
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl space-y-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Recent Saved Sessions</span>
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {communicationHistory.slice(0, 5).map((s, idx) => (
              <div key={s.id || s._id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <div className="font-semibold text-slate-100">{s.simplifiedText}</div>
                <div className="text-[10px] text-slate-500 font-mono mt-1">
                  {s.sourceLanguage?.toUpperCase()} → {s.outputLanguage?.toUpperCase()} • {s.cellCount} cells
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunicationScreen;
