import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { User, Check, Save, LogOut, Sparkles, Shield } from 'lucide-react';
import { SUPPORTED_OUTPUT_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';

const ProfileScreen = () => {
  const { userProfile, updateUserProfile, navigateTo } = useApp();
  const { logout, user, authMode } = useAuth();

  const [formData, setFormData] = useState({ ...userProfile });
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    setFormData({ ...userProfile });
  }, [userProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await updateUserProfile(formData);
    setSaveNotice(
      res.localOnly
        ? 'Profile saved locally (backend offline — will sync when backend is reachable).'
        : 'Profile settings saved and synced to backend!'
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleLogout = async () => {
    if (logout) {
      await logout();
    }
    navigateTo('landing');
  };

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
            <User className="w-6 h-6 text-cyan-400" />
            <span>User Profile & Settings</span>
          </h2>
          <p className="text-xs text-slate-400">
            Account: <span className="text-slate-200 font-mono">{user?.email || 'Guest'}</span>
          </p>
        </div>

        <span
          className={`text-[11px] font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${
            authMode === 'firebase'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
              : 'bg-amber-950/70 border-amber-700 text-amber-300'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          {authMode === 'firebase' ? 'Firebase Cloud Auth' : 'Local Demo Auth'}
        </span>
      </div>

      <form onSubmit={handleSave} className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-5">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Full Name
          </label>
          <input
            type="text"
            required
            value={formData.name || ''}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm font-semibold focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Input Speech / Text Language
            </label>
            <span className="text-[10px] text-cyan-400 font-mono">Any Language Allowed</span>
          </div>
          <select
            value={formData.preferredInputLang || 'auto'}
            onChange={(e) => setFormData({ ...formData, preferredInputLang: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm font-semibold focus:outline-none"
          >
            {INPUT_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.name} {l.code !== 'auto' ? `(${l.nativeName})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Output Braille Language
            </label>
            <span className="text-[10px] text-amber-400 font-mono">Malayalam, Hindi or English only</span>
          </div>
          <select
            value={formData.preferredOutputLang || 'ml'}
            onChange={(e) => setFormData({ ...formData, preferredOutputLang: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm font-semibold focus:outline-none"
          >
            {SUPPORTED_OUTPUT_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Braille Code System
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'bharati', label: 'Bharati Braille (HI / ML)' },
              { id: 'english', label: 'English Braille' },
            ].map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => setFormData({ ...formData, brailleSystem: sys.id })}
                className={`py-3 px-4 rounded-xl border text-xs font-bold cursor-pointer ${
                  formData.brailleSystem === sys.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {sys.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Learning Level
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFormData({ ...formData, learningLevel: lvl })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  formData.learningLevel === lvl
                    ? 'bg-purple-500 text-white border-purple-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-5 h-5" />
          <span>Save Profile Changes</span>
        </button>

        {saved && (
          <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-semibold text-center flex items-center justify-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigateTo('onboarding')}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-slate-300 hover:text-cyan-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Replay Onboarding Tutorial</span>
        </button>

        <button
          onClick={handleLogout}
          className="p-4 rounded-2xl bg-rose-950/40 border border-rose-900/60 hover:bg-rose-900/60 text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out / Return to Landing Page</span>
        </button>
      </div>
    </div>
  );
};

export default ProfileScreen;
