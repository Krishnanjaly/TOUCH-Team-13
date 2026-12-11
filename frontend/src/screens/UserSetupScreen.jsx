import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { User, Globe, Binary, GraduationCap, ShieldCheck, ArrowRight } from 'lucide-react';
import { SUPPORTED_OUTPUT_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';

const UserSetupScreen = () => {
  const { userProfile, outputLanguage, updateUserProfile, navigateTo } = useApp();
  const { user, authMode } = useAuth();

  const [formData, setFormData] = useState({
    name: userProfile.name || '',
    preferredInputLang: userProfile.preferredInputLang || 'auto',
    preferredOutputLang: outputLanguage,
    brailleSystem: outputLanguage === 'en' ? 'english' : userProfile.brailleSystem || 'bharati',
    learningLevel: userProfile.learningLevel || 'Beginner',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData({
      name: userProfile.name || user?.displayName || '',
      preferredInputLang: userProfile.preferredInputLang || 'auto',
      preferredOutputLang: outputLanguage,
      brailleSystem: outputLanguage === 'en' ? 'english' : userProfile.brailleSystem || 'bharati',
      learningLevel: userProfile.learningLevel || 'Beginner',
    });
  }, [userProfile, user, outputLanguage]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await updateUserProfile(formData);
    try {
      localStorage.setItem('touch_onboarded', 'true');
      if (user?.uid) {
        localStorage.setItem(`touch_onboarded_${user.uid}`, 'true');
      }
    } catch (err) {
      console.warn('Failed to set onboarded flag', err);
    }
    setSaving(false);
    navigateTo('home');
  };

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <User className="w-6 h-6 text-cyan-400" />
          <span>User Setup & Preferences</span>
        </h2>
        <p className="text-xs text-slate-400">
          Configure profile settings for deafblind user, caregiver, or trainer.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-xl">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-cyan-400" />
            <span>User / Caregiver Name</span>
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter full name"
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 text-sm font-medium"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 justify-between">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>Input Speech / Text Language</span>
            </span>
            <span className="text-[10px] text-cyan-400 font-mono">Auto or Specific</span>
          </label>
          <select
            value={formData.preferredInputLang}
            onChange={(e) => setFormData({ ...formData, preferredInputLang: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 text-sm font-medium"
          >
            {INPUT_OPTIONS.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.name} {lang.code !== 'auto' ? `(${lang.nativeName})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 justify-between">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>Output Braille Language</span>
            </span>
            <span className="text-[10px] text-amber-400 font-mono">Malayalam, Hindi or English only</span>
          </label>
          <select
            value={formData.preferredOutputLang}
            onChange={(e) => {
              const lang = e.target.value;
              setFormData({
                ...formData,
                preferredOutputLang: lang,
                brailleSystem: lang === 'en' ? 'english' : 'bharati',
              });
            }}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 text-sm font-medium"
          >
            {SUPPORTED_OUTPUT_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Binary className="w-3.5 h-3.5 text-purple-400" />
            <span>Preferred Braille System</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'bharati', label: 'Bharati Braille', desc: 'Indian Languages (HI / ML)' },
              { id: 'english', label: 'English Braille', desc: 'Standard Grade 1 Code' },
            ].map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => setFormData({ ...formData, brailleSystem: sys.id })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  formData.brailleSystem === sys.id
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 ring-2 ring-cyan-500/40'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-slate-100">{sys.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{sys.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-pink-400" />
            <span>Finger Braille Learning Level</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFormData({ ...formData, learningLevel: lvl })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                  formData.learningLevel === lvl
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-slate-950 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-start gap-3 text-xs text-slate-400">
          <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-200 block">
              Account Isolation ({authMode === 'firebase' ? 'Firebase Cloud Auth' : 'Local Demo Auth'})
            </span>
            Preferences and learning progress are saved per user ID to both local storage and the backend database.
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-950 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          <span>{saving ? 'Saving...' : 'Save Profile & Open Dashboard'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default UserSetupScreen;
