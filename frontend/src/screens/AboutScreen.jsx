import React from 'react';
import { Info, Sparkles, Cpu, Layers, Code2, Heart } from 'lucide-react';

const AboutScreen = () => {
  const TECH_STACK = [
    { name: 'React 18 + Vite + Tailwind', cat: 'Responsive Web App' },
    { name: 'ESP32 Microcontroller', cat: 'Hardware Microcontroller' },
    { name: 'Wi-Fi REST Endpoints', cat: 'Network Layer (HTTP JSON)' },
    { name: '6 Micro Vibration Motors', cat: 'Tactile Output (MOSFET Driver)' },
    { name: 'Flex Sensors + MPU6050', cat: 'Finger & Orientation Input' },
    { name: 'IR Proximity Detector', cat: 'Nearby Proximity Detection' },
    { name: 'Whisper / Sarvam / Web Speech', cat: 'Multilingual ASR Speech Engine' },
    { name: 'Gemini / Groq Llama 3 / OpenAI', cat: 'AI Contextual Simplification' },
    { name: 'Bharati Braille Standard', cat: 'Hindi & Malayalam Braille' },
    { name: 'English Braille Code', cat: 'Grade 1 Braille Standard' },
    { name: 'Node.js / Express + MongoDB', cat: 'Backend API & Persistence' },
    { name: 'Firebase Auth + Local Fallback', cat: 'User Authentication & Isolation' }
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Info className="w-6 h-6 text-cyan-400" />
          <span>About TOUCH System</span>
        </h2>
        <p className="text-xs text-slate-400">
          Final-Year Engineering Project • Tactile Output Using Contextual Hand Braille
        </p>
      </div>

      {/* Main Branding Card */}
      <div className="bg-gradient-to-br from-cyan-950/80 via-slate-900 to-slate-950 border border-cyan-500/40 p-6 rounded-3xl shadow-2xl space-y-4 text-center">
        <div className="inline-block p-4 rounded-3xl bg-slate-950 border border-cyan-800 shadow-xl">
          <Sparkles className="w-10 h-10 text-cyan-400" />
        </div>

        <div className="space-y-1">
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
            TOUCH
          </h1>
          <p className="text-sm font-bold uppercase tracking-widest text-slate-300">
            Tactile Output Using Contextual Hand Braille
          </p>
          <div className="inline-block px-4 py-1.5 rounded-full bg-slate-950 border border-cyan-900 text-cyan-300 text-xs font-semibold mt-2">
            "Turning Speech into Touch"
          </div>
        </div>

        <p className="text-xs text-slate-300 max-w-xl mx-auto leading-relaxed">
          TOUCH is an AI-powered wearable assistive glove system designed to help deafblind individuals receive spoken information in English, Hindi, and Malayalam through Finger Braille tactile vibrations.
        </p>
      </div>

      {/* Engineering Purpose Card */}
      <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-400" />
          <span>Project Purpose & Assistive Technology Impact</span>
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Communication for deafblind individuals often relies heavily on human interpreters who manually perform tactile signing or Finger Braille on the user's hand. TOUCH automates this process by integrating speech recognition, AI contextual text simplification, Bharati Braille encoding, and an ESP32-controlled 6-motor tactile glove, offering deafblind individuals greater independence in public and private environments.
        </p>
      </div>

      {/* Core Technologies Grid */}
      <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
          <Code2 className="w-4 h-4 text-cyan-400" />
          <span>Core Engineering Technologies</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {TECH_STACK.map((tech, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-0.5">
              <div className="text-xs font-bold text-slate-100">{tech.name}</div>
              <div className="text-[10px] text-slate-400 font-mono">{tech.cat}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AboutScreen;
