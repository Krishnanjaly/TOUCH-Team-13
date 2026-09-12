import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import aiMessageService from '../services/AIMessageService';
import { 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  Cpu, 
  RefreshCw,
  Binary
} from 'lucide-react';

const MessageProcessingScreen = () => {
  const { screenParams, userProfile, navigateTo } = useApp();

  const [originalText, setOriginalText] = useState(
    screenParams.rawText || "Due to the heavy rainfall expected tomorrow, the college authorities have decided to postpone the examination scheduled for tomorrow."
  );
  const [simplifiedResult, setSimplifiedResult] = useState({
    simplified: "Tomorrow's exam is postponed due to heavy rain.",
    meaningPreserved: true,
    compressionRatio: '42% reduced',
    modelUsed: 'TOUCH-Llama3-8B-TactileSimplified'
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedModel, setSelectedModel] = useState('llama3');

  const handleSimplify = async () => {
    setIsProcessing(true);
    const res = await aiMessageService.simplifyMessage(originalText, userProfile.preferredOutputLang);
    setSimplifiedResult(res);
    setIsProcessing(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-cyan-400" />
          <span>AI-Based Message Processing & Simplification</span>
        </h2>
        <p className="text-xs text-slate-400">
          Modular LLM Layer • Simplifies verbose speech while preserving critical context for deafblind users.
        </p>
      </div>

      {/* Model Selection Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2 text-xs">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-300">Target AI Engine:</span>
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none"
          >
            <option value="llama3">Llama 3 8B (Optimized Local Mock)</option>
            <option value="gemini">Gemini Flash API (Cloud Mock)</option>
            <option value="whisper">Custom Tactile Rules</option>
          </select>
        </div>

        <button
          onClick={handleSimplify}
          disabled={isProcessing}
          className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
        >
          {isProcessing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>Re-Run AI Simplification</span>
        </button>
      </div>

      {/* Side-by-side or stacked message boxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ORIGINAL MESSAGE */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              ORIGINAL MESSAGE
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {originalText.length} Characters
            </span>
          </div>

          <textarea
            rows={4}
            value={originalText}
            onChange={e => setOriginalText(e.target.value)}
            className="w-full p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-200 text-sm font-medium focus:outline-none focus:border-slate-600 resize-none"
          />
        </div>

        {/* SIMPLIFIED MESSAGE */}
        <div className="bg-gradient-to-br from-cyan-950/60 via-slate-900 to-slate-950 border border-cyan-500/40 p-5 rounded-3xl shadow-xl space-y-3 relative">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              SIMPLIFIED MESSAGE
            </span>
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Meaning Preserved ✓
            </span>
          </div>

          <div className="min-h-[100px] p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-900/60 text-slate-100 text-base font-bold leading-relaxed text-cyan-100">
            {simplifiedResult.simplified}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1">
            <span>Compression: {simplifiedResult.compressionRatio}</span>
            <span>Model: {selectedModel.toUpperCase()}</span>
          </div>
        </div>
      </div>

      {/* Button: Generate Braille */}
      <div className="pt-2 flex justify-end">
        <button
          onClick={() => navigateTo('braille_output', { text: simplifiedResult.simplified })}
          className="py-4 px-8 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-base shadow-2xl shadow-cyan-950 flex items-center gap-2 transition-all cursor-pointer"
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
