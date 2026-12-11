import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Check,
  Save,
  LogOut,
  Sparkles,
  Shield,
  ArrowLeft,
  Globe,
  Binary,
  GraduationCap,
  Cpu,
  Sliders,
  ChevronRight,
} from 'lucide-react';
import { SUPPORTED_OUTPUT_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';

const ProfileScreen = () => {
  const {
    userProfile,
    outputLanguage,
    setOutputLanguage,
    updateUserProfile,
    demoMode,
    toggleDemoMode,
    deviceState,
    navigateTo,
  } = useApp();
  const { logout, user, authMode } = useAuth();

  const [formData, setFormData] = useState({ ...userProfile, preferredOutputLang: outputLanguage });
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData({ ...userProfile, preferredOutputLang: outputLanguage });
  }, [userProfile, outputLanguage]);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateUserProfile(formData);
    setSaveNotice(
      res.localOnly
        ? 'Settings saved locally (backend offline — will sync when online).'
        : 'Settings saved and synced!'
    );
    setIsSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleOutputLangSelect = (langCode) => {
    setFormData((prev) => ({
      ...prev,
      preferredOutputLang: langCode,
      brailleSystem: langCode === 'en' ? 'english' : 'bharati',
    }));
    setOutputLanguage(langCode);
  };

  const handleLogout = async () => {
    if (logout) {
      await logout();
    }
    navigateTo('landing');
  };

  const orderedOutputLanguages = ['en', 'hi', 'ml']
    .map((code) => SUPPORTED_OUTPUT_LANGUAGES.find((l) => l.code === code))
    .filter(Boolean);

  return (
    <div
      className="max-w-md mx-auto w-full px-3 pt-1 pb-28 space-y-4 overflow-x-hidden"
      style={{ paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Compact Mobile Page Header with Back Button & Title */}
      <div className="flex items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label="Back to Dashboard"
            className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-100 leading-tight truncate">
              Settings
            </h1>
            <p className="text-[11px] text-slate-400 font-mono truncate">
              {user?.email || 'Guest Account'}
            </p>
          </div>
        </div>

        <span
          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 ${
            authMode === 'firebase'
              ? 'bg-emerald-950/70 border-emerald-700/70 text-emerald-300'
              : 'bg-amber-950/70 border-amber-700/70 text-amber-300'
          }`}
        >
          <Shield className="w-3 h-3" />
          <span>{authMode === 'firebase' ? 'Cloud Auth' : 'Local Demo'}</span>
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Section 1: Account Profile */}
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Profile
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Personal details & display name
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-full-name"
              className="text-[11px] font-semibold text-slate-400 block"
            >
              Full Name
            </label>
            <input
              id="settings-full-name"
              type="text"
              required
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter your name"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm font-semibold focus:outline-none focus:border-cyan-400 transition-colors"
            />
          </div>
        </section>

        {/* Section 2: Language & Braille Preferences */}
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Language & Braille
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Speech input & tactile output format
              </p>
            </div>
          </div>

          {/* Input Language */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="settings-input-lang"
                className="text-[11px] font-semibold text-slate-400"
              >
                Input Speech Language
              </label>
              <span className="text-[10px] text-cyan-400 font-mono">Any Supported</span>
            </div>
            <select
              id="settings-input-lang"
              value={formData.preferredInputLang || 'auto'}
              onChange={(e) => setFormData({ ...formData, preferredInputLang: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm font-semibold focus:outline-none focus:border-cyan-400"
            >
              {INPUT_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.name} {l.code !== 'auto' ? `(${l.nativeName})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Output Braille Language */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-400">
                Output Braille Language
              </span>
              <span className="text-[10px] text-amber-400 font-mono">Synced App-Wide</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {orderedOutputLanguages.map((lang) => {
                const isSelected = (formData.preferredOutputLang || outputLanguage) === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleOutputLangSelect(lang.code)}
                    className={`min-h-[54px] py-2 px-2 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 active:scale-95 ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/40 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-bold">
                      <span>{lang.name}</span>
                      {isSelected && <Check className="w-3 h-3 text-cyan-400" />}
                    </div>
                    <span className="text-[10px] text-slate-400 leading-tight">{lang.nativeName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Braille Code System */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
              <Binary className="w-3.5 h-3.5 text-cyan-400" />
              <span>Braille Code System</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'bharati', label: 'Bharati (HI / ML)' },
                { id: 'english', label: 'English Braille' },
              ].map((sys) => {
                const isActive = formData.brailleSystem === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, brailleSystem: sys.id })}
                    className={`min-h-[44px] py-2.5 px-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sys.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Learning & Hardware Mode Switches */}
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Learning & Glove Mode
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Skill tier & ESP32 simulation toggle
              </p>
            </div>
          </div>

          {/* Learning Level */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 block">
              Finger Braille Level
            </span>
            <div className="grid grid-cols-3 gap-2">
              {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => {
                const isActive = formData.learningLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setFormData({ ...formData, learningLevel: lvl })}
                    className={`min-h-[44px] py-2.5 px-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-purple-500 text-white border-purple-400 shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Toggle Switch: Demo Mode */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                Demo Simulation Mode
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {demoMode ? 'Simulating glove motors & sensors' : 'Using physical ESP32 hardware'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              aria-label="Toggle Demo Simulation Mode"
              onClick={() => toggleDemoMode(!demoMode)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer border ${
                demoMode
                  ? 'bg-cyan-500 border-cyan-400'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  demoMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Primary Save Action */}
        <button
          type="submit"
          disabled={isSaving}
          className="w-full min-h-[50px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-xl shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving Settings...' : 'Save Settings'}</span>
        </button>

        {saved && (
          <div className="p-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-semibold text-center flex items-center justify-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}
      </form>

      {/* Section 4: More App & Hardware Settings List */}
      <section className="rounded-3xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-xl divide-y divide-slate-800/80">
        {[
          {
            id: 'braille_settings',
            icon: Sliders,
            iconColor: 'text-purple-400',
            title: 'Tactile Speed & Vibration',
            subtitle: `${formData.vibrationDurationMs || 1200} ms pulse • ${formData.tactileIntensity || 'High'} intensity`,
          },
          {
            id: 'device_settings',
            icon: Cpu,
            iconColor: 'text-emerald-400',
            title: 'ESP32 Glove & Sensors',
            subtitle: `${deviceState.connected ? 'Connected' : 'Disconnected'} • ${deviceState.ipAddress}`,
          },
          {
            id: 'language_settings',
            icon: Globe,
            iconColor: 'text-cyan-400',
            title: 'Detailed Language Engine',
            subtitle: 'Configure input & output language options',
          },
          {
            id: 'onboarding',
            icon: Sparkles,
            iconColor: 'text-blue-400',
            title: 'Replay Onboarding Tutorial',
            subtitle: 'View interactive TOUCH walkthrough',
          },
        ].map((row) => {
          const RowIcon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => navigateTo(row.id)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 active:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                  <RowIcon className={`w-4 h-4 ${row.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {row.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {row.subtitle}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Sign Out Action */}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full min-h-[48px] p-3.5 rounded-2xl bg-rose-950/40 border border-rose-900/60 hover:bg-rose-900/60 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out</span>
      </button>
    </div>
  );
};

export default ProfileScreen;
