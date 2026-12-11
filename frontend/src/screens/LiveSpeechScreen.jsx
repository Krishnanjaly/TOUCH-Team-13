import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import speechService from '../services/SpeechService';
import languageService, { INPUT_OPTIONS } from '../services/LanguageService';
import {
  Mic,
  Play,
  Pause,
  Square,
  Trash2,
  ArrowRight,
  AlertCircle,
  Loader2,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { LanguageBadge } from '../components/StatusBadge';

const LiveSpeechScreen = () => {
  const { userProfile, demoMode, navigateTo } = useApp();

  const [status, setStatus] = useState('idle'); // idle | listening | paused | transcribing | stopped | error
  const [transcript, setTranscript] = useState('');
  const [detectedLang, setDetectedLang] = useState('en');
  const [selectedLang, setSelectedLang] = useState(userProfile.preferredInputLang || 'auto');
  const [speechProvider, setSpeechProvider] = useState('auto'); // auto | webspeech | backend | demo
  const [activeProviderLabel, setActiveProviderLabel] = useState(null);
  const [isSimulatedResult, setIsSimulatedResult] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [capabilities] = useState(() => speechService.getCapabilities());

  useEffect(() => {
    setSelectedLang(userProfile.preferredInputLang || 'auto');
  }, [userProfile.preferredInputLang]);

  useEffect(() => {
    return () => {
      if (speechService.isListening) {
        speechService.stopListening();
      }
    };
  }, []);

  const handleStart = async () => {
    setErrorMessage(null);
    setIsSimulatedResult(false);
    try {
      setStatus('listening');
      await speechService.startListening({
        lang: selectedLang,
        provider: speechProvider,
        onUpdate: (data) => {
          if (data.text !== undefined) setTranscript(data.text);
          if (data.detectedLanguage) setDetectedLang(data.detectedLanguage);
          if (data.provider) setActiveProviderLabel(data.provider);
          if (data.isSimulated !== undefined) setIsSimulatedResult(data.isSimulated);
          if (data.status === 'error') {
            setErrorMessage(data.error || 'Speech recognition error');
            setStatus('error');
          } else if (data.status) {
            setStatus(data.status === 'recognizing' ? 'listening' : data.status);
          }
        },
      });
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message || 'Could not start speech capture.');
    }
  };

  const handlePauseResume = () => {
    if (status === 'paused') {
      speechService.resumeListening();
      setStatus('listening');
    } else if (status === 'listening') {
      speechService.pauseListening();
      setStatus('paused');
    }
  };

  const handleStop = async () => {
    try {
      setStatus('transcribing');
      const res = await speechService.stopListening();
      if (res?.text !== undefined) setTranscript(res.text);
      if (res?.detectedLanguage) setDetectedLang(res.detectedLanguage);
      setStatus('stopped');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message || 'Failed to transcribe recorded audio.');
    }
  };

  const handleClear = async () => {
    if (speechService.isListening) {
      await speechService.stopListening();
    }
    setStatus('idle');
    setTranscript('');
    setErrorMessage(null);
    setIsSimulatedResult(false);
  };

  const isListeningOrPaused = status === 'listening' || status === 'paused';

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Mic className="w-6 h-6 text-cyan-400" />
          <span>Live Speech Capture</span>
        </h2>
        <p className="text-xs text-slate-400">
          Real browser microphone capture via Web Speech API or backend Whisper / Sarvam / AI4Bharat STT.
        </p>
      </div>

      {/* Provider & Language Controls */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="speech-input-lang" className="text-xs font-bold text-slate-400 uppercase">
              Input:
            </label>
            <select
              id="speech-input-lang"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              disabled={isListeningOrPaused}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold"
            >
              {INPUT_OPTIONS.slice(0, 4).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="speech-provider" className="text-xs font-bold text-slate-400 uppercase">
              Engine:
            </label>
            <select
              id="speech-provider"
              value={speechProvider}
              onChange={(e) => setSpeechProvider(e.target.value)}
              disabled={isListeningOrPaused}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold"
            >
              <option value="auto">Auto (Backend STT → Web Speech)</option>
              <option value="webspeech">Browser Web Speech API</option>
              <option value="backend">Backend Whisper / Sarvam / AI4Bharat</option>
              {demoMode && <option value="demo">Demo Simulation (Sample Audio)</option>}
            </select>
          </div>
        </div>

        <LanguageBadge
          label={languageService.getLanguageLabel(detectedLang)}
          code={detectedLang}
          type="Detected"
        />
      </div>

      {!capabilities.microphoneSupported && (
        <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-800 text-amber-200 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Browser microphone API is unavailable in this environment (HTTPS or localhost required). You can still type or paste text directly in the transcript box below.
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Transcript Box */}
      <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl shadow-2xl space-y-3 relative overflow-hidden">
        {status === 'listening' && (
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 via-cyan-400 to-blue-500 animate-pulse" />
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            SPEECH TRANSCRIPT STREAM
          </span>
          <div className="flex items-center gap-2">
            {isSimulatedResult && (
              <span className="px-2 py-0.5 rounded bg-amber-950 border border-amber-700 text-amber-300 text-[10px]">
                SIMULATED DEMO TEXT
              </span>
            )}
            {activeProviderLabel && (
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]">
                {activeProviderLabel}
              </span>
            )}
            <span className={status === 'listening' ? 'text-rose-400 font-bold' : ''}>
              {status === 'listening'
                ? '● RECORDING (MIC ACTIVE)'
                : status === 'paused'
                ? '❚❚ PAUSED'
                : status === 'transcribing'
                ? 'TRANSCRIBING...'
                : 'READY'}
            </span>
          </div>
        </div>

        <textarea
          rows={5}
          aria-label="Recognized speech transcript"
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            if (e.target.value.trim()) {
              setDetectedLang(languageService.detectLanguage(e.target.value));
            }
          }}
          placeholder="Click 'Start Capture' and speak into your microphone, or type/edit text here..."
          className="w-full p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-100 text-base leading-relaxed font-medium focus:outline-none focus:border-cyan-500 resize-y"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleStart}
          disabled={isListeningOrPaused || status === 'transcribing'}
          className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{status === 'listening' ? 'Recording...' : 'Start Capture'}</span>
        </button>

        <button
          onClick={handlePauseResume}
          disabled={!isListeningOrPaused}
          className="py-3.5 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40"
        >
          {status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          <span>{status === 'paused' ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          onClick={handleStop}
          disabled={!isListeningOrPaused}
          className="py-3.5 px-5 rounded-2xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700 text-emerald-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40"
        >
          {status === 'transcribing' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
          <span>Stop</span>
        </button>

        <button
          onClick={handleClear}
          className="py-3.5 px-5 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear</span>
        </button>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          disabled={!transcript.trim()}
          onClick={() =>
            navigateTo('message_processing', {
              rawText: transcript,
              sourceLanguage: detectedLang,
            })
          }
          className="py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-xl flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40"
        >
          <Sparkles className="w-4 h-4" />
          <span>Send Transcript to AI Simplification</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default LiveSpeechScreen;
