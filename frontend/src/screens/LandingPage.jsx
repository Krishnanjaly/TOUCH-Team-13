import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Loader2 } from 'lucide-react';

const BRAILLE_CYCLES = [
  [1, 0, 0, 0, 0, 0], // A
  [1, 1, 0, 0, 0, 0], // B
  [1, 0, 0, 1, 0, 0], // C
  [1, 0, 0, 1, 1, 0], // D
  [1, 1, 0, 1, 0, 0], // F
  [1, 0, 1, 0, 0, 0], // K / क / ക
  [1, 0, 1, 1, 0, 0], // M / म / മ
];

// 6 Finger vibration nodes mapped to Left (Dots 1-3) and Right (Dots 4-6) gloved fingers
const GLOVE_VIBRATION_POINTS = [
  { dot: 1, cx: 112, cy: 62 },  // Left Index
  { dot: 2, cx: 88, cy: 52 },   // Left Middle
  { dot: 3, cx: 64, cy: 68 },   // Left Ring
  { dot: 4, cx: 188, cy: 62 },  // Right Index
  { dot: 5, cx: 212, cy: 52 },  // Right Middle
  { dot: 6, cx: 236, cy: 68 },  // Right Ring
];

const LandingPage = () => {
  const { navigateTo } = useApp();
  const { isAuthenticated, loginAsGuest } = useAuth();
  const [activeDots, setActiveDots] = useState([1, 2, 4]);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    let idx = 0;
    const interval = setInterval(() => {
      const pattern = BRAILLE_CYCLES[idx % BRAILLE_CYCLES.length];
      setActiveDots(pattern.map((v, i) => (v ? i + 1 : 0)).filter(Boolean));
      idx += 1;
    }, 1600);
    return () => clearInterval(interval);
  }, []);

  const handleGetStarted = async () => {
    if (isNavigating) return;
    setIsNavigating(true);
    try {
      if (!isAuthenticated) {
        await loginAsGuest();
      }
      navigateTo('home');
    } finally {
      setIsNavigating(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-between px-6 py-7 sm:py-9 relative overflow-hidden">
      {/* Subtle Existing Ambient Background Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[380px] h-[280px] bg-cyan-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[360px] h-[260px] bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-sm flex-1 flex flex-col items-center justify-between text-center relative z-10 gap-5">
        {/* 1. TOP SECTION: Existing TOUCH Logo, App Name & Subtitle */}
        <header
          className="flex flex-col items-center space-y-2.5 pt-1 animate-welcome-fade"
          style={{ animationDelay: '0ms' }}
        >
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/30 shadow-xl shadow-cyan-950/60">
            <div className="grid grid-cols-2 gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((dot) => (
                <div
                  key={dot}
                  className={`w-2 h-2 rounded-full transition-all duration-500 ${
                    [1, 2, 4].includes(dot)
                      ? 'bg-cyan-400 shadow-sm shadow-cyan-400/70'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
            TOUCH
          </h1>

          <p className="text-xs font-medium text-slate-400 leading-relaxed max-w-[270px]">
            Tactile Output Using Contextual Hand-Braille Communication.
          </p>
        </header>

        {/* 2. MAIN ILLUSTRATION: Smart Communication Glove with 6 Finger Vibration Points, Speech Waves & Braille Dots */}
        <div
          className="w-full flex items-center justify-center py-1 animate-welcome-fade"
          style={{ animationDelay: '120ms' }}
        >
          <div className="relative w-full max-w-[300px] aspect-[300/220] flex items-center justify-center animate-float">
            <svg
              viewBox="0 0 300 220"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full drop-shadow-[0_18px_35px_rgba(6,182,212,0.18)]"
              role="img"
              aria-label="TOUCH smart communication glove illustration showing six vibration points, speech waves, and Braille dots"
            >
              <defs>
                <linearGradient id="gloveFill" x1="0" y1="0" x2="300" y2="220" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="55%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
                <linearGradient id="gloveStroke" x1="30" y1="40" x2="270" y2="200" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.65" />
                  <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity="0.65" />
                </linearGradient>
                <radialGradient id="centerGlow" cx="50%" cy="55%" r="50%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft radial backdrop */}
              <ellipse cx="150" cy="122" rx="126" ry="82" fill="url(#centerGlow)" />

              {/* Decorative Speech Waves (top-left & top-right subtle arcs) */}
              <g stroke="#22d3ee" strokeLinecap="round" fill="none">
                <path d="M22 104 C16 94, 16 78, 22 68" strokeWidth="2" strokeOpacity="0.35" />
                <path d="M13 112 C4 96, 4 74, 13 58" strokeWidth="1.75" strokeOpacity="0.2" />
                <path d="M278 104 C284 94, 284 78, 278 68" strokeWidth="2" strokeOpacity="0.35" />
                <path d="M287 112 C296 96, 296 74, 287 58" strokeWidth="1.75" strokeOpacity="0.2" />
              </g>

              {/* Decorative Floating 6-Dot Braille Cell (center-top bridge) */}
              <g transform="translate(141, 14)">
                {[
                  { x: 0, y: 0, dot: 1 },
                  { x: 0, y: 10, dot: 2 },
                  { x: 0, y: 20, dot: 3 },
                  { x: 12, y: 0, dot: 4 },
                  { x: 12, y: 10, dot: 5 },
                  { x: 12, y: 20, dot: 6 },
                ].map((cellDot) => {
                  const isOn = activeDots.includes(cellDot.dot);
                  return (
                    <circle
                      key={cellDot.dot}
                      cx={cellDot.x + 3}
                      cy={cellDot.y + 3}
                      r={isOn ? 3.2 : 2.3}
                      fill={isOn ? '#22d3ee' : '#334155'}
                      opacity={isOn ? 0.95 : 0.65}
                    />
                  );
                })}
              </g>

              {/* Left Hand Smart Glove (Dots 1, 2, 3: Index, Middle, Ring) */}
              <g>
                <path
                  d="M48 164 L40 112 C38 103 48 99 52 108 L57 124 L56 68 C56 58 72 58 72 68 L74 114 L80 52 C80 42 96 42 96 52 L98 114 L104 62 C104 52 120 52 120 62 L120 124 L132 116 C140 111 146 121 138 129 L118 152 L114 178 C113 187 106 194 96 194 L62 194 C53 194 49 186 48 164 Z"
                  fill="url(#gloveFill)"
                  stroke="url(#gloveStroke)"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {/* Glove circuit traces */}
                <path
                  d="M64 76 L68 148 M88 60 L88 148 M112 70 L104 148"
                  stroke="#38bdf8"
                  strokeOpacity="0.28"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                />
                {/* Wrist controller cuff */}
                <rect x="57" y="176" width="52" height="14" rx="5" fill="#0f172a" stroke="#22d3ee" strokeOpacity="0.4" strokeWidth="1.2" />
                <circle cx="83" cy="183" r="2.5" fill="#22d3ee" opacity="0.8" />
              </g>

              {/* Right Hand Smart Glove (Dots 4, 5, 6: Index, Middle, Ring) */}
              <g>
                <path
                  d="M252 164 L260 112 C262 103 252 99 248 108 L243 124 L244 68 C244 58 228 58 228 68 L226 114 L220 52 C220 42 204 42 204 52 L202 114 L196 62 C196 52 180 52 180 62 L180 124 L168 116 C160 111 154 121 162 129 L182 152 L186 178 C187 187 194 194 204 194 L238 194 C247 194 251 186 252 164 Z"
                  fill="url(#gloveFill)"
                  stroke="url(#gloveStroke)"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {/* Glove circuit traces */}
                <path
                  d="M236 76 L232 148 M212 60 L212 148 M188 70 L196 148"
                  stroke="#60a5fa"
                  strokeOpacity="0.28"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                />
                {/* Wrist controller cuff */}
                <rect x="191" y="176" width="52" height="14" rx="5" fill="#0f172a" stroke="#60a5fa" strokeOpacity="0.4" strokeWidth="1.2" />
                <circle cx="217" cy="183" r="2.5" fill="#60a5fa" opacity="0.8" />
              </g>

              {/* 6 Finger Vibration Points with Live Pulse Ripples */}
              {GLOVE_VIBRATION_POINTS.map((pt) => {
                const isActive = activeDots.includes(pt.dot);
                return (
                  <g key={pt.dot}>
                    {isActive && (
                      <>
                        <circle
                          cx={pt.cx}
                          cy={pt.cy}
                          r="13"
                          stroke="#22d3ee"
                          strokeOpacity="0.35"
                          strokeWidth="1.5"
                          className="animate-ping"
                          style={{ transformOrigin: `${pt.cx}px ${pt.cy}px` }}
                        />
                        <circle
                          cx={pt.cx}
                          cy={pt.cy}
                          r="9"
                          fill="#22d3ee"
                          fillOpacity="0.22"
                        />
                      </>
                    )}
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r={isActive ? 5.5 : 4.5}
                      fill={isActive ? '#22d3ee' : '#1e293b'}
                      stroke={isActive ? '#e0f2fe' : '#475569'}
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 3. WELCOME MESSAGE & 4. MAIN ACTION */}
        <div
          className="w-full space-y-5 animate-welcome-fade"
          style={{ animationDelay: '220ms' }}
        >
          <div className="space-y-2.5">
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-100 leading-tight">
              Communication Beyond Words
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs mx-auto">
              Experience a new way to connect through multilingual speech and tactile Braille communication.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleGetStarted}
              disabled={isNavigating}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] cursor-pointer disabled:opacity-60"
            >
              {isNavigating ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>Get Started</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => navigateTo('login')}
                className="text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer py-1"
              >
                Sign in with account
              </button>
            )}
          </div>
        </div>

        {/* 5. BOTTOM SECTION */}
        <footer
          className="pb-1 animate-welcome-fade"
          style={{ animationDelay: '320ms' }}
        >
          <p className="text-xs text-slate-500 font-medium tracking-wide">
            Breaking barriers through touch.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;
