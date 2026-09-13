import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Radio, Globe, Sparkles, GraduationCap, ChevronRight, Check } from 'lucide-react';

const SLIDES = [
  {
    id: 1,
    title: 'Communicate Through Touch',
    subtitle: 'Tactile Speech Conversion',
    description: 'TOUCH converts spoken speech captured by the glove microphone directly into Finger Braille tactile vibrations on 6 finger motors.',
    icon: Radio,
    color: 'from-cyan-500 to-blue-600',
    badge: 'Finger Braille Engine'
  },
  {
    id: 2,
    title: 'Multilingual Communication',
    subtitle: 'English, Hindi & Malayalam',
    description: 'Full support for English, Hindi, and Malayalam speech recognition and Bharati Braille tactile encoding tailored for Indian regional languages.',
    icon: Globe,
    color: 'from-blue-500 to-indigo-600',
    badge: 'Bharati Braille Standard'
  },
  {
    id: 3,
    title: 'AI-Powered Simplification',
    subtitle: 'Preserving Core Information',
    description: 'Long and complex speech is intelligently processed by AI models (Llama 3 / Gemini) to extract concise, high-priority tactile messages.',
    icon: Sparkles,
    color: 'from-indigo-500 to-purple-600',
    badge: 'LLM Context Preserved'
  },
  {
    id: 4,
    title: 'Learn Finger Braille',
    subtitle: 'Interactive Training System',
    description: 'Built-in training module with flex sensor finger detection, passive tactile demonstration, and real-time accuracy feedback.',
    icon: GraduationCap,
    color: 'from-purple-500 to-pink-600',
    badge: 'Flex Sensor Detection'
  }
];

const OnboardingScreen = () => {
  const { navigateTo } = useApp();
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;

  const isLast = currentSlide === SLIDES.length - 1;

  const markTutorialCompleted = () => {
    try {
      localStorage.setItem('touch_onboarded', 'true');
      if (user?.uid) {
        localStorage.setItem(`touch_onboarded_${user.uid}`, 'true');
      }
    } catch (e) {
      console.warn('Could not set onboarding status', e);
    }
  };

  const handleNext = () => {
    if (isLast) {
      markTutorialCompleted();
      navigateTo('user_setup');
    } else {
      setCurrentSlide(prev => prev + 1);
    }
  };

  const handleSkip = () => {
    markTutorialCompleted();
    navigateTo('user_setup');
  };

  return (
    <div className="min-h-[85vh] max-w-lg mx-auto flex flex-col justify-between p-6">
      {/* Header controls */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {SLIDES.map((_, idx) => (
            <div
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === currentSlide ? 'w-8 bg-cyan-400' : 'w-2 bg-slate-800'
              }`}
            />
          ))}
        </div>
        <button
          onClick={handleSkip}
          className="text-xs font-semibold text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Slide Body */}
      <div className="my-auto py-8 text-center space-y-6">
        <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl">
          <div className={`absolute inset-0 bg-gradient-to-tr ${slide.color} opacity-20 rounded-3xl blur-xl`} />
          <Icon className="w-12 h-12 text-cyan-400 relative z-10" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-cyan-400 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800/60 inline-block">
            {slide.badge}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            {slide.title}
          </h2>
          <p className="text-sm font-semibold text-slate-400">
            {slide.subtitle}
          </p>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
          {slide.description}
        </p>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <button
          onClick={handleNext}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-950 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <span>{isLast ? 'Get Started' : 'Next'}</span>
          {isLast ? <Check className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default OnboardingScreen;
