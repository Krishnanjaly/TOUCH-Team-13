import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import aiMessageService from '../services/AIMessageService';
import { SUPPORTED_OUTPUT_LANGUAGES } from '../services/LanguageService';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Cpu,
  RefreshCw,
  Binary,
  AlertCircle,
} from 'lucide-react';

const MessageProcessingScreen = () => {
  const { screenParams, userProfile, demoMode, navigateTo } = useApp();

  const [originalText, setOriginalText] = useState(screenParams.rawText || '');
  const [targetLanguage, setTargetLanguage] = useState(userProfile.preferredOutputLang || 'ml');
  const [selectedProvider, setSelectedProvider] = useState('auto');
  const [simplifiedText, setSimplifiedText] = useState('');
  const [meta, setMeta] = useState({
    detectedLanguage: screenParams.sourceLanguage || 'auto',
    compressionRatio: '',
    modelUsed: '',
    isSimulated: false,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const runSimplification = async (textToProcess = originalText, allowFallback = demoMode) => {
    if (!textToProcess || !textToProcess.trim()) {
      setErrorMessage('Enter or capture a message first before running AI simplification.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await aiMessageService.simplifyMessage(textToProcess, targetLanguage, {
        sourceLanguage: screenParams.sourceLanguage || 'auto',
        provider: selectedProvider,
        allowDemoFallback: allowFallback,
      });
      setSimplifiedText(res.simplified);
      setMeta({
        detectedLanguage: res.detectedLanguage,
        compressionRatio: res.compressionRatio,
        modelUsed: res.modelUsed,
        isSimulated: Boolean(res.isSimulated),
      });
    } catch (err) {
      setErrorMessage(err.message || 'AI simplification failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (screenParams.rawText) {
      setOriginalText(screenParams.rawText);
      runSimplification(screenParams.rawText, demoMode);
    }
  }, [screenParams.rawText]);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-cyan-400" />
          <span>AI-Based Message Processing & Simplification</span>
        </h2>
        <p className="text-xs text-slate-400">
          Simplifies long speech into short tactile-friendly sentences while preserving dates, numbers, names, and instructions.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <label htmlFor="ai-provider-select" className="font-bold text-slate-300">
              AI Provider:
            </label>
            <select
              id="ai-provider-select"
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none"
            >
              <option value="auto">Auto (Configured Backend LLM)</option>
              <option value="gemini">Google Gemini</option>
              <option value="groq">Groq (Llama 3)</option>
              <option value="openai">OpenAI</option>
              <option value="custom">Custom / Local Ollama</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="ai-target-lang" className="font-bold text-slate-300">
              Output Language:
            </label>
            <select
              id="ai-target-lang"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none"
            >
              {SUPPORTED_OUTPUT_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() => runSimplification(originalText, demoMode)}
          disabled={isProcessing || !originalText.trim()}
          className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-40"
        >
          {isProcessing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isProcessing ? 'Simplifying...' : 'Simplify Message'}</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => runSimplification(originalText, false)}
              className="px-3 py-1.5 rounded-lg bg-rose-900 hover:bg-rose-800 text-white font-semibold cursor-pointer"
            >
              Retry Real LLM
            </button>
            {demoMode && (
              <button
                onClick={() => runSimplification(originalText, true)}
                className="px-3 py-1.5 rounded-lg bg-amber-900/80 hover:bg-amber-800 text-amber-100 font-semibold cursor-pointer"
              >
                Use Demo Fallback
              </button>
            )}
          </div>
        </div>
      )}

      {/* Editable Original & Simplified Messages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              ORIGINAL MESSAGE (Editable)
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {originalText.length} Chars • Source: {meta.detectedLanguage.toUpperCase()}
            </span>
          </div>

          <textarea
            rows={5}
            aria-label="Original message"
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            placeholder="Paste or type spoken transcript here..."
            className="w-full p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-200 text-sm font-medium focus:outline-none focus:border-cyan-500 resize-y"
          />
        </div>

        <div className="bg-gradient-to-br from-cyan-950/60 via-slate-900 to-slate-950 border border-cyan-500/40 p-5 rounded-3xl shadow-xl space-y-3 relative">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              SIMPLIFIED MESSAGE (Editable)
            </span>
            {simplifiedText && (
              <span
                className={`text-[10px] font-mono border px-2 py-0.5 rounded font-semibold flex items-center gap-1 ${
                  meta.isSimulated
                    ? 'bg-amber-950 text-amber-300 border-amber-700'
                    : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {meta.isSimulated ? 'Demo Fallback' : 'AI Verified'}
              </span>
            )}
          </div>

          <textarea
            rows={5}
            aria-label="Simplified message"
            value={simplifiedText}
            onChange={(e) => setSimplifiedText(e.target.value)}
            placeholder={isProcessing ? 'Processing message with AI...' : 'Click "Simplify Message" or enter simplified tactile text...'}
            className="w-full p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-900/60 text-cyan-100 text-base font-bold leading-relaxed focus:outline-none focus:border-cyan-400 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono pt-1">
            <span>{meta.compressionRatio ? `Compression: ${meta.compressionRatio}` : 'Ready'}</span>
            <span className="truncate max-w-[240px]">{meta.modelUsed || 'No model run yet'}</span>
          </div>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          disabled={!(simplifiedText || originalText).trim()}
          onClick={() =>
            navigateTo('braille_output', {
              text: (simplifiedText || originalText).trim(),
              originalText: originalText.trim(),
              sourceLanguage: meta.detectedLanguage,
              outputLanguage: targetLanguage,
            })
          }
          className="py-4 px-8 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-base shadow-2xl shadow-cyan-950 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40"
        >
          <Binary className="w-5 h-5" />
          <span>Generate Braille & Send to Glove</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default MessageProcessingScreen;
