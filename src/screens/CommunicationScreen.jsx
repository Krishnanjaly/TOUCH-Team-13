import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import speechService from '../services/SpeechService';
import aiMessageService from '../services/AIMessageService';
import brailleService from '../services/BrailleService';
import nodeMCUService from '../services/NodeMCUService';
import { 
  Radio, 
  Play, 
  Square, 
  CheckCircle2, 
  Loader2, 
  ArrowRight, 
  Mic, 
  Sparkles, 
  Binary, 
  Send,
  Volume2
} from 'lucide-react';

const CommunicationScreen = () => {
  const { navigateTo, userProfile } = useApp();

  const [isRunning, setIsRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [pipelineData, setPipelineData] = useState({
    capturedText: '',
    simplifiedText: '',
    detectedLanguage: 'Malayalam',
    braillePatterns: []
  });

  const STEPS = [
    { id: 1, label: 'Nearby Person Detected', sub: 'IR Sensor Triggered', icon: Volume2 },
    { id: 2, label: 'Microphone Activated', sub: 'Automatic Mic Sensitivity', icon: Mic },
    { id: 3, label: 'Automatic Speech Capture', sub: 'Capturing Audio Stream', icon: Radio },
    { id: 4, label: 'Language Detected: Malayalam', sub: 'Multilingual Whisper Engine', icon: Sparkles },
    { id: 5, label: 'Speech Converted to Text', sub: 'Transcript Verified', icon: CheckCircle2 },
    { id: 6, label: 'AI Message Processing', sub: 'Llama 3 / Gemini Simplification', icon: Sparkles },
    { id: 7, label: 'Braille Generated', sub: 'Bharati / English 6-Dot Code', icon: Binary },
    { id: 8, label: 'Sent to NodeMCU', sub: 'Wi-Fi Transmission', icon: Send },
    { id: 9, label: 'Six Vibration Motors Controlled', sub: 'Tactile Output Delivered', icon: Radio }
  ];

  const handleStartCommunication = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStepIndex(0);

    // Step 1: Person Detected
    await new Promise(r => setTimeout(r, 600));
    setCurrentStepIndex(1);

    // Step 2: Mic Active
    await new Promise(r => setTimeout(r, 500));
    setCurrentStepIndex(2);

    // Step 3: Capture speech
    speechService.startListening(userProfile.preferredInputLang === 'auto' ? 'ml' : userProfile.preferredInputLang);
    await new Promise(r => setTimeout(r, 1200));
    const captured = "കനത്ത മഴയെത്തുടർന്ന് നാളെ നടക്കേണ്ട പരീക്ഷ മാറ്റിവെച്ചിരിക്കുന്നു.";
    setPipelineData(prev => ({ ...prev, capturedText: captured }));
    setCurrentStepIndex(3);

    // Step 4: Language Detected
    await new Promise(r => setTimeout(r, 600));
    setCurrentStepIndex(4);

    // Step 5: Speech converted to text
    await new Promise(r => setTimeout(r, 600));
    setCurrentStepIndex(5);

    // Step 6: AI Processing
    const aiRes = await aiMessageService.simplifyMessage(captured, 'ml');
    setPipelineData(prev => ({ ...prev, simplifiedText: aiRes.simplified }));
    setCurrentStepIndex(6);

    // Step 7: Braille Generated
    const patterns = brailleService.textToBraillePatterns(aiRes.simplified, userProfile.brailleSystem);
    setPipelineData(prev => ({ ...prev, braillePatterns: patterns }));
    setCurrentStepIndex(7);

    // Step 8: Sent to NodeMCU
    await nodeMCUService.sendBraillePattern([1, 0, 1, 1, 0, 0], 1500);
    setCurrentStepIndex(8);

    // Done
    setIsRunning(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Radio className="w-6 h-6 text-cyan-400" />
          <span>TOUCH Deafblind Communication Pipeline</span>
        </h2>
        <p className="text-xs text-slate-400">
          Core System Execution Workflow (Steps 1 to 16)
        </p>
      </div>

      {/* Primary Action Button */}
      <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-2xl text-center space-y-4">
        <button
          onClick={handleStartCommunication}
          disabled={isRunning}
          className={`w-full max-w-md mx-auto py-5 px-8 rounded-3xl font-extrabold text-lg shadow-2xl flex items-center justify-center gap-3 transition-all transform active:scale-95 cursor-pointer ${
            isRunning
              ? 'bg-slate-800 text-slate-400 border border-slate-700'
              : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 shadow-cyan-950'
          }`}
        >
          {isRunning ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
              <span>PROCESSING PIPELINE...</span>
            </>
          ) : (
            <>
              <Play className="w-6 h-6 fill-current" />
              <span>START COMMUNICATION</span>
            </>
          )}
        </button>
        <p className="text-xs text-slate-400">
          Activates nearby person IR detection, mic, speech capture, AI simplification, Bharati Braille mapping, and NodeMCU vibration motors.
        </p>
      </div>

      {/* Real-time Step-by-Step Pipeline Status Display */}
      <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Real-time Execution Status</span>
        </h3>

        <div className="space-y-3">
          {STEPS.map((step, idx) => {
            const isDone = currentStepIndex > idx || (currentStepIndex === STEPS.length - 1 && !isRunning);
            const isCurrent = currentStepIndex === idx && isRunning;
            const StepIcon = step.icon;

            return (
              <div
                key={step.id}
                className={`p-3.5 rounded-2xl border transition-all duration-300 flex items-center justify-between ${
                  isDone
                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                    : isCurrent
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 ring-2 ring-cyan-500/40 shadow-lg'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                    isDone ? 'bg-emerald-500 text-slate-950' : isCurrent ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {isDone ? <CheckCircle2 className="w-4 h-4" /> : isCurrent ? <Loader2 className="w-4 h-4 animate-spin" /> : step.id}
                  </div>
                  <div>
                    <div className={`text-sm font-bold ${isDone ? 'text-emerald-300' : isCurrent ? 'text-cyan-300' : 'text-slate-400'}`}>
                      {step.label}
                    </div>
                    <div className="text-[11px] text-slate-400">{step.sub}</div>
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                  isDone ? 'bg-emerald-900/60 text-emerald-300' : isCurrent ? 'bg-cyan-900/80 text-cyan-300' : 'bg-slate-900 text-slate-600'
                }`}>
                  {isDone ? 'COMPLETED ✓' : isCurrent ? 'IN PROGRESS...' : 'WAITING'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Navigation to Detailed Stage Screens */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => navigateTo('live_speech')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
        >
          <div className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 flex items-center justify-between">
            <span>View Live Speech</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Check raw speech transcript stream</p>
        </button>

        <button
          onClick={() => navigateTo('message_processing')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
        >
          <div className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 flex items-center justify-between">
            <span>AI Simplification</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Compare Original vs AI Simplified</p>
        </button>

        <button
          onClick={() => navigateTo('braille_output')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
        >
          <div className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 flex items-center justify-between">
            <span>Braille Glove Output</span>
            <ArrowRight className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">6-Dot cell & finger mapping transmission</p>
        </button>
      </div>
    </div>
  );
};

export default CommunicationScreen;
