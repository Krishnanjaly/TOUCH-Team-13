import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import speechService from '../services/SpeechService';
import aiMessageService from '../services/AIMessageService';
import brailleService from '../services/BrailleService';
import esp32Service from '../services/ESP32Service';
import languageService, { INPUT_OPTIONS } from '../services/LanguageService';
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
  Globe,
} from 'lucide-react';

const CommunicationScreen = () => {
  const {
    navigateTo,
    outputLanguage,
    userProfile,
    deviceState,
    demoMode,
    communicationHistory,
    saveCommunicationSession,
  } = useApp();

  const [stage, setStage] = useState('ready'); // ready | listening | simplifying | encoded | playing | completed | error
  const [speechProvider, setSpeechProvider] = useState('auto');

  const [transcript, setTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('auto');
  const [simplifiedText, setSimplifiedText] = useState('');
  const [aiMeta, setAiMeta] = useState({ modelUsed: '', isSimulated: false });
  const [encodedResult, setEncodedResult] = useState(null);
  const [activeCellIdx, setActiveCellIdx] = useState(0);
  const [seqState, setSeqState] = useState({ isPlaying: false, isPaused: false });
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    const unsub = esp32Service.subscribeSequence((snap) => {
      setSeqState({ isPlaying: snap.isPlaying, isPaused: snap.isPaused });
      if (snap.isPlaying) {
        setActiveCellIdx(snap.currentIndex);
      }
    });
    return () => {
      unsub();
      if (speechService.isListening) speechService.stopListening();
      esp32Service.stopSequence();
    };
  }, []);

  const formatDetectedLanguage = (code) => {
    if (!code || code === 'auto') return null;
    const match = INPUT_OPTIONS.find((opt) => opt.code === code);
    if (!match) return code.toUpperCase();
    if (match.nativeName && match.nativeName !== match.name) {
      return `${match.name} (${match.nativeName})`;
    }
    return match.name;
  };

  const detectedLanguageDisplay = formatDetectedLanguage(detectedLanguage);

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
    { id: 3, label: 'Speech-to-Text & Language Detection', sub: detectedLanguageDisplay ? `Detected: ${detectedLanguageDisplay}` : 'Multilingual ASR', icon: CheckCircle2 },
    { id: 4, label: 'AI Message Simplification', sub: aiMeta.modelUsed || 'LLM Context Preservation', icon: Sparkles },
    { id: 5, label: 'Verified Braille Encoding', sub: `${outputLanguage === 'en' ? 'English' : 'Bharati'} 6-Dot Code`, icon: Binary },
    { id: 6, label: 'ESP32 Glove Check & Transmit', sub: deviceState.connected ? `Connected (${deviceState.ipAddress})` : 'Check Connection', icon: Send },
    { id: 7, label: 'Sequential 6-Motor Tactile Output', sub: 'Pause / Replay / Stop Enabled', icon: Radio },
  ];

  const handleStartPipeline = async () => {
    setErrorMessage(null);
    setSimplifiedText('');
    setEncodedResult(null);
    setActiveCellIdx(0);
    setDetectedLanguage('auto');

    try {
      setStage('listening');
      const res = await speechService.startListening({
        lang: userProfile.preferredInputLang || 'auto',
        provider: speechProvider,
        onUpdate: (data) => {
          if (data.text !== undefined) {
            setTranscript(data.text);
            if (data.detectedLanguage) {
              setDetectedLanguage(data.detectedLanguage);
            } else if (data.text.trim()) {
              setDetectedLanguage(languageService.detectLanguage(data.text));
            }
          } else if (data.detectedLanguage) {
            setDetectedLanguage(data.detectedLanguage);
          }

          if (data.status === 'error') {
            setErrorMessage(data.error);
            setStage('error');
          }
        },
      });

      // If demo simulation finished synchronously with text, advance immediately
      if (speechProvider === 'demo' && res?.text) {
        const srcLang = res.detectedLanguage || languageService.detectLanguage(res.text);
        setDetectedLanguage(srcLang);
        await runProcessingAndPlayback(res.text, srcLang);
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
      const srcLang = res?.detectedLanguage || (textToProcess ? languageService.detectLanguage(textToProcess) : 'auto');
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
        setErrorMessage('ESP32 glove is disconnected in Hardware Mode. Connect in Glove Connection screen before transmitting.');
        setStage('error');
        return;
      }

      if (encoded.cells.length > 0) {
        setStage('playing');
        const playRes = await esp32Service.playBrailleSequence(encoded.cells, {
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

  const handleManualTranscriptChange = (e) => {
    const val = e.target.value;
    setTranscript(val);
    if (val.trim()) {
      setDetectedLanguage(languageService.detectLanguage(val));
    } else {
      setDetectedLanguage('auto');
    }
  };

  const activeCell = encodedResult?.cells?.[activeCellIdx] || null;

  return (
    <div className="w-full max-w-md mx-auto px-3 py-2 pb-28 space-y-4 overflow-x-hidden">
      {/* Compact Mobile Header Title */}
      <div className="px-1 pt-1 space-y-1">
        <h2 className="text-xl font-black text-slate-100 flex items-center gap-2">
          <Radio className="w-5 h-5 text-cyan-400 shrink-0" />
          <span>Speak to Glove</span>
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Speech capture → Language detection → AI simplification → ESP32 6-motor tactile output.
        </p>
      </div>

      {/* Controls Card */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-3xl shadow-2xl space-y-4">
        <div className="text-xs space-y-1.5">
          <label htmlFor="comm-speech-mode" className="block font-bold text-slate-400 uppercase tracking-wider">
            Speech Input Engine
          </label>
          <select
            id="comm-speech-mode"
            value={speechProvider}
            onChange={(e) => setSpeechProvider(e.target.value)}
            disabled={stage === 'listening' || stage === 'playing'}
            className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-slate-200 font-semibold text-xs focus:outline-none focus:border-cyan-400"
          >
            <option value="auto">Real Microphone (Auto STT)</option>
          </select>
        </div>

        <div className="pt-0.5">
          {stage !== 'listening' ? (
            <button
              type="button"
              onClick={handleStartPipeline}
              disabled={stage === 'simplifying' || stage === 'playing'}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-sm shadow-xl shadow-cyan-500/20 flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-40"
            >
              {stage === 'simplifying' ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  <span>PROCESSING MESSAGE...</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5 shrink-0" />
                  <span>START COMMUNICATION</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopSpeechAndProcess}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-extrabold text-sm shadow-xl flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] transition-all"
            >
              <Square className="w-5 h-5 fill-current shrink-0" />
              <span>STOP &amp; DELIVER BRAILLE</span>
            </button>
          )}
        </div>

        {/* Captured / Manual Transcript Section */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
            <span className="truncate">CAPTURED / MANUAL TRANSCRIPT</span>
            <span className={`shrink-0 ${stage === 'listening' ? 'text-rose-400 font-bold' : ''}`}>
              {stage === 'listening' ? '● RECORDING' : stage.toUpperCase()}
            </span>
          </div>

          {/* Dynamic Detected Speech Language Display */}
          {detectedLanguageDisplay && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-cyan-950/50 border border-cyan-500/30 flex items-center gap-2 text-xs">
              <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-slate-400 font-medium">Detected Language: </span>
                <span className="text-cyan-300 font-bold break-words">{detectedLanguageDisplay}</span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="comm-transcript-input" className="block text-[11px] font-semibold text-slate-300">
              Recognized Speech:
            </label>
            <textarea
              id="comm-transcript-input"
              rows={3}
              value={transcript}
              onChange={handleManualTranscriptChange}
              placeholder="Speak after clicking Start Communication, or enter text here and tap Process Text..."
              className="w-full p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm leading-relaxed focus:outline-none focus:border-cyan-500 resize-y"
            />
          </div>

          {transcript.trim() && stage !== 'listening' && stage !== 'playing' && (
            <button
              type="button"
              disabled={stage === 'simplifying'}
              onClick={() => {
                const srcLang = detectedLanguage !== 'auto' ? detectedLanguage : languageService.detectLanguage(transcript);
                setDetectedLanguage(srcLang);
                runProcessingAndPlayback(transcript.trim(), srcLang);
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {stage === 'simplifying' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Simplifying &amp; Encoding Braille...</span>
                </>
              ) : (
                <span>Process Current Text → Glove</span>
              )}
            </button>
          )}
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span className="break-words">{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Active Simplified Message + Full Braille Preview + Tactile Playback Controls */}
      {(simplifiedText || encodedResult) && (
        <div className="bg-slate-900/70 border border-cyan-500/30 p-4 rounded-3xl shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <span className="text-xs font-bold uppercase text-cyan-300">
              AI Simplified Message ({outputLanguage.toUpperCase()})
            </span>
            <div className="flex items-center gap-1.5">
              {aiMeta.modelUsed && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 font-mono">
                  {aiMeta.modelUsed}
                </span>
              )}
              {aiMeta.isSimulated && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 border border-amber-700 text-amber-300 font-mono">
                  Demo Fallback
                </span>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-base font-bold text-slate-100 break-words leading-relaxed">
            {simplifiedText}
          </div>

          {/* Full Braille Encoding of the Simplified Text */}
          {encodedResult && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>SIMPLIFIED TEXT IN BRAILLE</span>
                <span>{encodedResult.cells.length} cells</span>
              </div>

              {encodedResult.unicodeText && (
                <div className="p-3 rounded-2xl bg-slate-950 border border-cyan-900/60 text-xl tracking-widest text-cyan-300 font-mono break-all">
                  {encodedResult.unicodeText}
                </div>
              )}

              {encodedResult.cells.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                  {encodedResult.cells.map((cell, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveCellIdx(idx)}
                      className={`px-2 py-1.5 rounded-xl border text-center min-w-[38px] cursor-pointer transition-all ${
                        idx === activeCellIdx
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-sm font-mono leading-none">{cell.unicode}</div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {cell.char === ' ' ? '␣' : cell.char}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeCell && (
            <div className="flex flex-col items-center gap-4 pt-2 border-t border-slate-800">
              <BrailleDotDisplay pattern={activeCell.pattern} size="small" />
              <div className="w-full space-y-2.5 text-center">
                <div className="text-xs font-mono text-cyan-300">
                  Cell {activeCellIdx + 1}/{encodedResult.cells.length}: "{activeCell.char}" {activeCell.unicode}{' '}
                  (Dots: {activeCell.activeDots?.join(', ') || 'Space'})
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => (seqState.isPaused ? esp32Service.resumeSequence() : esp32Service.pauseSequence())}
                    disabled={!seqState.isPlaying}
                    className="py-2.5 px-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    {seqState.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{seqState.isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => esp32Service.sendBraillePattern(activeCell.pattern, userProfile.vibrationDurationMs || 1200)}
                    className="py-2.5 px-2 rounded-xl bg-slate-800 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => esp32Service.stopSequence()}
                    className="py-2.5 px-2 rounded-xl bg-rose-950 border border-rose-800 text-rose-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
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

      {/* Execution Status Steps */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Execution Status</span>
        </h3>
        <div className="space-y-2">
          {STEPS.map((step, idx) => {
            const isDone = stage === 'completed' || stepIndex > idx;
            const isCurrent = stepIndex === idx && stage !== 'completed' && stage !== 'error';
            return (
              <div
                key={step.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                  isDone
                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                    : isCurrent
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">{step.id}. {step.label}</div>
                  <div className="text-[11px] opacity-80 truncate">{step.sub}</div>
                </div>
                <span className="font-mono text-[10px] shrink-0">
                  {isDone ? 'DONE ✓' : isCurrent ? 'ACTIVE...' : 'READY'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage Screens (Vertical Mobile Stack) */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => navigateTo('live_speech')}
          className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-bold text-slate-200">Live Speech Screen</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Detailed mic &amp; ASR controls</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo('message_processing', { rawText: transcript })}
          className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-bold text-slate-200">AI Simplification</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Edit original &amp; simplified text</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo('braille_output', { text: simplifiedText || transcript, outputLanguage })}
          className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-bold text-slate-200">Braille Glove Output</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Cell slider &amp; speed controls</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>

      {communicationHistory.length > 0 && (
        <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-3xl space-y-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Recent Saved Sessions</span>
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {communicationHistory.slice(0, 5).map((s, idx) => (
              <div key={s.id || s._id || idx} className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
                <div className="font-semibold text-slate-100 break-words">{s.simplifiedText}</div>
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
