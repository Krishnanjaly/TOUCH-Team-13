import React from 'react';
import { useApp } from '../context/AppContext';
import { Sparkles, ArrowRight, Hand, Radio } from 'lucide-react';

const SplashScreen = () => {
  const { navigateTo } = useApp();

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-between p-6 text-center">
      <div />

      {/* Main Branding Graphic */}
      <div className="flex flex-col items-center max-w-md mx-auto space-y-6">
        {/* Animated 6-dot tactile glove symbol */}
        <div className="relative flex items-center justify-center w-28 h-28 rounded-3xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/40 shadow-2xl shadow-cyan-950">
          <div className="absolute inset-0 bg-cyan-500/10 rounded-3xl animate-ping opacity-25" />
          <div className="grid grid-cols-2 gap-3 z-10">
            {[1, 2, 3, 4, 5, 6].map(dot => (
              <div
                key={dot}
                className={`w-4 h-4 rounded-full transition-all duration-500 ${
                  [1, 2, 4].includes(dot)
                    ? 'bg-cyan-400 shadow-lg shadow-cyan-400/80 animate-pulse'
                    : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Project Titles */}
        <div className="space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
            TOUCH
          </h1>
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-300">
            Tactile Output Using Contextual Hand Braille
          </p>
          <div className="inline-block px-4 py-1.5 rounded-full bg-slate-900 border border-cyan-900/60 text-cyan-300 text-xs font-semibold mt-2">
            "Turning Speech into Touch"
          </div>
        </div>

        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          AI-Powered wearable assistive glove converting spoken information in English, Hindi, and Malayalam into Finger Braille vibrations for deafblind individuals.
        </p>
      </div>

      {/* Action CTA */}
      <div className="w-full max-w-sm space-y-3 pt-6">
        <button
          onClick={() => navigateTo('onboarding')}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-950 flex items-center justify-center gap-2 transition-all transform active:scale-95 cursor-pointer"
        >
          <span>Explore TOUCH System</span>
          <ArrowRight className="w-5 h-5" />
        </button>

        <button
          onClick={() => navigateTo('home')}
          className="w-full py-3 px-6 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition-all cursor-pointer"
        >
          Skip directly to Dashboard
        </button>
      </div>
    </div>
  );
};

export default SplashScreen;
