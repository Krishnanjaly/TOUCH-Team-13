import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  Radio,
  Globe,
  Sparkles,
  GraduationCap,
  ArrowRight,
  Mic,
  Brain,
  Hand,
  ChevronRight,
  Zap,
  Shield,
  Wifi,
  Users,
  Heart,
  Eye,
  EyeOff,
  Volume2,
  LayoutDashboard
} from 'lucide-react';

const LandingPage = () => {
  const { navigateTo } = useApp();
  const { isAuthenticated } = useAuth();
  const [activeDots, setActiveDots] = useState([1, 2, 4]);

  const handleStart = () => {
    if (isAuthenticated) {
      navigateTo('home');
    } else {
      navigateTo('login');
    }
  };

  // Animate the braille dots pattern
  useEffect(() => {
    const patterns = [
      [1, 0, 0, 0, 0, 0],       // A
      [1, 1, 0, 0, 0, 0],       // B
      [1, 0, 0, 1, 0, 0],       // C
      [1, 0, 0, 1, 1, 0],       // D
      [1, 1, 0, 1, 0, 0],       // F
      [1, 0, 1, 0, 0, 0],       // K (Bharati क)
      [1, 0, 1, 1, 0, 0],       // M (Bharati म)
      [1, 0, 1, 1, 1, 0],       // N (Bharati ന)
    ];
    let idx = 0;
    const interval = setInterval(() => {
      const pattern = patterns[idx % patterns.length];
      setActiveDots(pattern.map((v, i) => v ? i + 1 : 0).filter(Boolean));
      idx++;
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">

      {/* ===================== NAVIGATION BAR ===================== */}
      <nav className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-2xl border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mini braille logo */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 grid grid-cols-2 gap-1 p-1.5">
              {[1,2,3,4,5,6].map(d => (
                <div key={d} className={`w-1.5 h-1.5 rounded-full ${[1,2,4].includes(d) ? 'bg-cyan-400' : 'bg-slate-700'}`} />
              ))}
            </div>
            <span className="font-extrabold text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400">
              TOUCH
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => navigateTo('home')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-sm font-bold shadow-lg flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Open Dashboard</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigateTo('login')}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  Log In
                </button>
                <button
                  onClick={() => navigateTo('login')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-sm font-bold shadow-lg shadow-cyan-500/20 transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ===================== HERO SECTION ===================== */}
      <section className="relative py-20 sm:py-32 px-4 sm:px-8 overflow-hidden">
        {/* Background glows */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl" />

        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-20 relative z-10">
          {/* Left: Text */}
          <div className="flex-1 text-center lg:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-950/80 border border-cyan-800/60 text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI-Powered Assistive Technology</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
                Turning Speech
              </span>
              <br />
              <span className="text-slate-100">Into Touch</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed">
              TOUCH is a wearable assistive glove that converts spoken language into 
              <span className="text-cyan-300 font-semibold"> 6-dot Finger Braille vibrations</span>, 
              empowering deafblind individuals to perceive real-time communication through touch.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-2">
              <button
                onClick={handleStart}
                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span>{isAuthenticated ? 'Open TOUCH Dashboard' : 'Get Started Free'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-8 py-4 rounded-2xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white font-semibold text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>See How It Works</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Trust badges */}
            <div className="flex items-center gap-6 justify-center lg:justify-start pt-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-cyan-500/60" /> Secure Auth</span>
              <span className="flex items-center gap-1.5"><Wifi className="w-4 h-4 text-blue-500/60" /> Wi-Fi Connected</span>
              <span className="flex items-center gap-1.5"><Globe className="w-4 h-4 text-indigo-500/60" /> Multilingual</span>
            </div>
          </div>

          {/* Right: Animated Glove Visual */}
          <div className="flex-shrink-0 relative">
            <div className="relative w-56 h-56 sm:w-72 sm:h-72">
              {/* Outer glow ring */}
              <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-tr from-cyan-500/10 via-blue-500/5 to-indigo-500/10 animate-pulse" />
              <div className="absolute -inset-3 rounded-[3rem] border border-cyan-500/10 animate-ping opacity-20" />
              
              {/* Main container */}
              <div className="relative w-full h-full rounded-[2.5rem] bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-cyan-500/30 shadow-2xl shadow-cyan-950/50 flex flex-col items-center justify-center gap-4 p-8">
                {/* Hand icon */}
                <Hand className="w-12 h-12 text-cyan-400/30 absolute top-5 right-5" />
                
                {/* 6-dot grid */}
                <div className="grid grid-cols-2 gap-4 z-10">
                  {[1, 2, 3, 4, 5, 6].map(dot => {
                    const isActive = activeDots.includes(dot);
                    return (
                      <div
                        key={dot}
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full transition-all duration-500 flex items-center justify-center text-xs font-bold ${
                          isActive
                            ? 'bg-cyan-400 shadow-lg shadow-cyan-400/60 text-slate-950 scale-110'
                            : 'bg-slate-800 border border-slate-700 text-slate-600 scale-100'
                        }`}
                      >
                        {dot}
                      </div>
                    );
                  })}
                </div>

                {/* Label */}
                <div className="text-center mt-2">
                  <div className="text-xs font-bold text-cyan-400 tracking-wider">6-DOT BRAILLE</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Live Pattern Preview</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FEATURES SECTION ===================== */}
      <section className="py-20 px-4 sm:px-8 bg-slate-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 space-y-3">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-950/80 border border-blue-800/60 text-blue-300 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>Core Capabilities</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-100">
              Everything You Need for <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">Tactile Communication</span>
            </h2>
            <p className="text-slate-400 text-sm max-w-2xl mx-auto">
              A complete end-to-end pipeline from speech capture to tactile Braille output, powered by AI and delivered through a wearable glove.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Mic,
                title: 'Live Speech Capture',
                desc: 'Real-time microphone capture with background noise reduction and dominant speaker selection.',
                color: 'cyan',
                gradient: 'from-cyan-500/20 to-cyan-600/5'
              },
              {
                icon: Globe,
                title: 'Multilingual Support',
                desc: 'Input speech in any language. Output Braille in Malayalam, Hindi, and English with auto-detection.',
                color: 'blue',
                gradient: 'from-blue-500/20 to-blue-600/5'
              },
              {
                icon: Brain,
                title: 'AI Simplification',
                desc: 'Complex sentences are condensed into concise, vital-info-only messages using LLM models (Llama 3 / Gemini).',
                color: 'indigo',
                gradient: 'from-indigo-500/20 to-indigo-600/5'
              },
              {
                icon: Radio,
                title: '6-Dot Braille Output',
                desc: 'Characters encoded into standard English Braille or Bharati Braille 6-dot patterns for tactile delivery.',
                color: 'purple',
                gradient: 'from-purple-500/20 to-purple-600/5'
              },
              {
                icon: GraduationCap,
                title: 'Interactive Training',
                desc: 'Built-in Finger Braille training with flex sensor detection, passive learning, and real-time accuracy feedback.',
                color: 'pink',
                gradient: 'from-pink-500/20 to-pink-600/5'
              },
              {
                icon: Wifi,
                title: 'NodeMCU Wi-Fi Glove',
                desc: 'Seamless wireless connection to the TOUCH glove via NodeMCU ESP8266 Wi-Fi REST API. No Bluetooth needed.',
                color: 'emerald',
                gradient: 'from-emerald-500/20 to-emerald-600/5'
              }
            ].map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div
                  key={idx}
                  className={`group p-6 rounded-3xl bg-gradient-to-br ${feature.gradient} border border-slate-800 hover:border-${feature.color}-500/40 transition-all duration-300 hover:shadow-xl hover:-translate-y-1`}
                >
                  <div className={`w-12 h-12 rounded-2xl bg-${feature.color}-500/20 border border-${feature.color}-500/30 flex items-center justify-center mb-4`}>
                    <Icon className={`w-6 h-6 text-${feature.color}-400`} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-100 mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== HOW IT WORKS ===================== */}
      <section id="how-it-works" className="py-20 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 space-y-3">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-950/80 border border-indigo-800/60 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>The Pipeline</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-100">
              How <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">TOUCH</span> Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: Volume2,
                title: 'Speech Captured',
                desc: 'The microphone captures ambient speech. AI detects the dominant speaker and reduces background noise.',
                color: 'cyan'
              },
              {
                step: '02',
                icon: Brain,
                title: 'AI Processes & Simplifies',
                desc: 'Language is detected, translated if needed, and simplified into a concise tactile-friendly message.',
                color: 'blue'
              },
              {
                step: '03',
                icon: Hand,
                title: 'Braille Delivered via Touch',
                desc: 'The message is converted to 6-dot Braille patterns and transmitted as vibrations to the user\'s fingers.',
                color: 'indigo'
              }
            ].map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="relative">
                  {/* Connector line */}
                  {idx < 2 && (
                    <div className="hidden md:block absolute top-16 -right-3 w-6 h-0.5 bg-gradient-to-r from-slate-700 to-slate-800" />
                  )}
                  
                  <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all text-center space-y-4">
                    <div className={`text-5xl font-black text-${step.color}-500/20 font-mono`}>{step.step}</div>
                    <div className={`w-16 h-16 mx-auto rounded-2xl bg-${step.color}-500/10 border border-${step.color}-500/20 flex items-center justify-center`}>
                      <Icon className={`w-8 h-8 text-${step.color}-400`} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-100">{step.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== ACCESSIBILITY MISSION ===================== */}
      <section className="py-20 px-4 sm:px-8 bg-gradient-to-b from-slate-900/50 to-slate-950">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-950/60 border border-pink-800/40 text-pink-300 text-xs font-bold uppercase tracking-wider">
            <Heart className="w-3.5 h-3.5" />
            <span>Our Mission</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black text-slate-100">
            Bridging the Communication Gap for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-rose-400">Deafblind Community</span>
          </h2>

          <p className="text-slate-400 text-base max-w-2xl mx-auto leading-relaxed">
            Over <span className="text-slate-200 font-semibold">2 million</span> people worldwide live with dual sensory loss. 
            TOUCH provides an affordable, AI-powered wearable solution that gives them direct access 
            to spoken conversation through the sense of touch.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            {[
              { icon: Eye, label: 'Vision Independent', desc: 'No visual interface needed' },
              { icon: EyeOff, label: 'Hearing Independent', desc: 'No audio required' },
              { icon: Hand, label: 'Touch Based', desc: '6-finger tactile system' }
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <Icon className="w-8 h-8 text-pink-400/80 mx-auto mb-3" />
                  <div className="font-bold text-slate-100 text-sm">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-1">{item.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================== CTA SECTION ===================== */}
      <section className="py-20 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="relative rounded-3xl bg-gradient-to-br from-cyan-950/80 via-blue-950/60 to-indigo-950/80 border border-cyan-500/30 p-10 sm:p-14 text-center overflow-hidden">
            {/* Background glow */}
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/5 via-transparent to-indigo-500/5" />
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl" />
            
            <div className="relative z-10 space-y-6">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-100">
                Ready to Experience TOUCH?
              </h2>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                Create your account, connect your glove, and start converting speech into tactile Braille today.
              </p>
              <button
                onClick={() => navigateTo('login')}
                className="px-10 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-500/25 inline-flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="py-10 px-4 sm:px-8 border-t border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">TOUCH</span>
            <span>• Tactile Output Using Contextual Hand Braille</span>
          </div>
          <div className="flex items-center gap-4">
            <span>NodeMCU Wi-Fi System</span>
            <span>•</span>
            <span>Bharati + English Braille</span>
            <span>•</span>
            <span className="font-mono">v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
