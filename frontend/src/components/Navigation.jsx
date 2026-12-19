import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Home,
  Radio,
  GraduationCap,
  Settings,
  X,
  Wifi,
  Mic,
  FileText,
  Sparkles,
  Binary,
  BookOpen,
  CheckCircle2,
  BarChart3,
  Globe,
  Cpu,
  User,
  HelpCircle,
  Info,
  ChevronRight,
  Layers,
  Clock
} from 'lucide-react';

const NAVIGATION_ITEMS = [
  { id: 'home', label: '1. Dashboard', icon: Home, category: 'Core' },
  { id: 'glove_connection', label: '2. ESP32 Glove Connect', icon: Wifi, category: 'Hardware' },
  { id: 'communication', label: '3. Communication Pipeline', icon: Radio, category: 'Core' },
  { id: 'live_speech', label: '4. Live Speech Capture', icon: Mic, category: 'Speech & AI' },
  { id: 'message_processing', label: '5. AI Message Simplification', icon: FileText, category: 'Speech & AI' },
  { id: 'braille_output', label: '6. Braille & Glove Output', icon: Binary, category: 'Braille & Output' },
  { id: 'finger_braille_training', label: '7. Training Hub', icon: GraduationCap, category: 'Finger Braille Training' },
  { id: 'practice_mode', label: '8. Interactive Practice', icon: BookOpen, category: 'Finger Braille Training' },
  { id: 'passive_learning', label: '9. Passive Tactile Learning', icon: Layers, category: 'Finger Braille Training' },
  { id: 'feedback', label: '10. Practice Feedback', icon: CheckCircle2, category: 'Finger Braille Training' },
  { id: 'learning_progress', label: '11. Learning Progress', icon: BarChart3, category: 'Finger Braille Training' },
  { id: 'language_settings', label: '12. Language Settings', icon: Globe, category: 'Settings' },
  { id: 'braille_settings', label: '13. Braille Settings', icon: Binary, category: 'Settings' },
  { id: 'device_settings', label: '14. ESP32 Device Diagnostics', icon: Cpu, category: 'Hardware' },
  { id: 'profile', label: '15. User Profile', icon: User, category: 'Account' },
  { id: 'help', label: '16. How To Use TOUCH', icon: HelpCircle, category: 'Information' },
  { id: 'about', label: '17. About TOUCH Project', icon: Info, category: 'Information' },
  { id: 'user_setup', label: '18. User Setup Screen', icon: User, category: 'Setup' },
  { id: 'onboarding', label: '19. Onboarding Slides', icon: Sparkles, category: 'Setup' },
  { id: 'splash', label: '20. Splash Screen', icon: Sparkles, category: 'Setup' }
];

const Navigation = ({ isOpen, onClose, showDock = true }) => {
  const { currentScreen, navigateTo } = useApp();

  const handleSelect = (id) => {
    navigateTo(id);
    onClose();
  };

  // Group items by category
  const categories = Array.from(new Set(NAVIGATION_ITEMS.map(i => i.category)));

  return (
    <>
      {/* Slide-over Drawer Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer Menu Panel */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] bg-slate-950 border-r border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                TOUCH
              </span>
              <span className="text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 px-1.5 py-0.5 rounded font-mono">
                20 Screens
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Tactile Output Using Contextual Hand Braille
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Screen List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {categories.map(cat => (
            <div key={cat} className="space-y-1">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1">
                {cat}
              </div>
              {NAVIGATION_ITEMS.filter(item => item.category === cat).map(item => {
                const Icon = item.icon;
                const isActive = currentScreen === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-950 to-blue-950 border border-cyan-500/50 text-cyan-300 font-semibold shadow-md'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/40 text-center">
          <p className="text-xs text-slate-400 font-mono">
            ESP32 Wi-Fi Braille Glove • v1.0
          </p>
        </div>
      </aside>

      {/* Floating App Dock Navigation Bar */}
      {showDock && (
      <nav className="fixed bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 max-w-md w-auto sm:w-full glass-nav rounded-2xl sm:rounded-full border border-slate-800/80 p-1.5 shadow-2xl shadow-cyan-950/60">
        <div className="flex items-center justify-around">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'communication', label: 'Speak', icon: Mic },
            { id: 'finger_braille_training', label: 'Learn', icon: BookOpen },
            { id: 'learning_progress', label: 'History', icon: Clock },
            { id: 'profile', label: 'Settings', icon: Settings }
          ].map(item => {
            const Icon = item.icon;
            const isActive =
              currentScreen === item.id ||
              (item.id === 'finger_braille_training' &&
                ['practice_mode', 'passive_learning', 'feedback'].includes(currentScreen));
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`relative flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl sm:rounded-full transition-all duration-300 cursor-pointer transform active:scale-95 ${
                  isActive 
                    ? 'text-cyan-400 font-bold bg-cyan-950/70 border border-cyan-500/30 shadow-lg shadow-cyan-500/20' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-cyan-400' : ''}`} />
                <span className="text-[10px] tracking-tight font-medium">{item.label}</span>
                {isActive && (
                  <span className="absolute -top-1 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-md shadow-cyan-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
      )}
    </>
  );
};

export default Navigation;
