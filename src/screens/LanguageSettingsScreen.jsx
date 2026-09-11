import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';
import { Globe, Check, AlertCircle, Sparkles } from 'lucide-react';

const LanguageSettingsScreen = () => {
  const { userProfile, updateUserProfile } = useApp();

  const [inputLang, setInputLang] = useState(userProfile.preferredInputLang || 'auto');
  const [outputLang, setOutputLang] = useState(userProfile.preferredOutputLang || 'ml');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateUserProfile({
      preferredInputLang: inputLang,
      preferredOutputLang: outputLang
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Globe className="w-6 h-6 text-cyan-400" />
          <span>Language Settings</span>
        </h2>
        <p className="text-xs text-slate-400">
          Independent configuration of Input Speech Language & Output Braille Language.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* INPUT SPEECH LANGUAGE CONFIGURATION */}
        <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              1. Input Speech Language
            </span>
            <span className="text-[11px] text-slate-400 font-mono">Microphone Capture</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INPUT_OPTIONS.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setInputLang(lang.code)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                  inputLang === lang.code
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 ring-2 ring-cyan-500/40 shadow-lg'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{lang.flag}</span>
                  <div>
                    <div className="text-sm font-bold text-slate-100">{lang.name}</div>
                    <div className="text-xs text-slate-400">{lang.nativeName}</div>
                  </div>
                </div>
                {inputLang === lang.code && <Check className="w-5 h-5 text-cyan-400" />}
              </button>
            ))}
          </div>
        </div>

        {/* OUTPUT BRAILLE LANGUAGE CONFIGURATION */}
        <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              2. Output Braille Language
            </span>
            <span className="text-[11px] text-slate-400 font-mono">Glove Vibration Output</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setOutputLang(lang.code)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  outputLang === lang.code
                    ? 'bg-blue-950/80 border-blue-400 text-blue-200 ring-2 ring-blue-500/40 shadow-lg'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="text-2xl">{lang.flag}</span>
                  {outputLang === lang.code && <Check className="w-5 h-5 text-blue-400" />}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-100">{lang.name}</div>
                  <div className="text-xs text-slate-400">{lang.nativeName}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Independence Disclaimer Card */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-200 block">Independent Language Architecture</span>
            Input speech language and output Braille language operate independently. Indian language inputs (Hindi / Malayalam) are not forced into English by default.
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Save Language Preferences</span>
        </button>

        {saveSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-semibold text-center">
            ✓ Language settings updated successfully!
          </div>
        )}
      </form>
    </div>
  );
};

export default LanguageSettingsScreen;
