import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_OUTPUT_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';
import { Globe, Check, AlertCircle, Sparkles, Languages, Info } from 'lucide-react';

const LanguageSettingsScreen = () => {
  const { userProfile, outputLanguage, hasSavedOutputLanguage, setOutputLanguage, updateUserProfile } = useApp();

  const [inputLang, setInputLang] = useState(userProfile.preferredInputLang || 'auto');
  const [outputLang, setOutputLang] = useState(outputLanguage);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setInputLang(userProfile.preferredInputLang || 'auto');
    setOutputLang(outputLanguage);
  }, [userProfile.preferredInputLang, outputLanguage]);

  const handleSelectOutputLanguage = async (langCode) => {
    setOutputLang(langCode);
    await setOutputLanguage(langCode);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateUserProfile({
      preferredInputLang: inputLang,
      preferredOutputLang: outputLang
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title Header */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Globe className="w-6 h-6 text-cyan-400" />
          <span>Language Settings</span>
        </h2>
        <p className="text-xs text-slate-400">
          Independent Language Engine: Speech/Text Input in <strong className="text-cyan-300">ANY Language</strong> ➔ Braille Output strictly in <strong className="text-blue-300">Malayalam, Hindi, or English</strong>.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. INPUT SPEECH / TEXT LANGUAGE CONFIGURATION (ANY LANGUAGE) */}
        <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <span className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              1. Input Speech & Text Language (Any Language Allowed)
            </span>
            <span className="text-[11px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-2.5 py-0.5 rounded-full font-mono font-semibold">
              Multilingual Whisper AI Engine
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Speakers, caregivers, or surrounding people can talk or type in <strong>ANY language worldwide</strong>. The TOUCH system automatically captures speech and translates it into your selected output Braille language.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
            {INPUT_OPTIONS.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setInputLang(lang.code)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                  inputLang === lang.code
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 ring-2 ring-cyan-500/40 shadow-lg'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{lang.flag}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-100">{lang.name}</div>
                    <div className="text-[11px] text-slate-400">{lang.nativeName}</div>
                  </div>
                </div>
                {inputLang === lang.code && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* 2. OUTPUT BRAILLE LANGUAGE CONFIGURATION (STRICTLY MALAYALAM, HINDI, ENGLISH) */}
        <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <span className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              2. Output Braille Language (Only 3 Supported)
            </span>
            <span className="text-[11px] bg-blue-950 text-blue-300 border border-blue-800 px-2.5 py-0.5 rounded-full font-mono font-semibold">
              Glove Tactile Vibration Output
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Select the deafblind user's preferred tactile output language for the 6-motor Braille glove. Output is <strong>strictly restricted to Malayalam, Hindi, or English</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {SUPPORTED_OUTPUT_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelectOutputLanguage(lang.code)}
                className={`p-5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  (hasSavedOutputLanguage || outputLang === lang.code) && outputLang === lang.code
                    ? 'bg-blue-950/80 border-blue-400 text-blue-200 ring-2 ring-blue-500/40 shadow-xl'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-3">
                  <span className="text-3xl">{lang.flag}</span>
                  {outputLang === lang.code && <Check className="w-5 h-5 text-blue-400" />}
                </div>
                <div>
                  <div className="text-base font-bold text-slate-100">{lang.name}</div>
                  <div className="text-xs text-slate-400">{lang.nativeName}</div>
                  <div className="text-[10px] text-cyan-400 font-mono mt-2">
                    {lang.code === 'en' ? 'English Braille Code' : 'Bharati Braille Standard'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Language Architecture Explanation */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-start gap-3">
          <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-slate-200 block">Any Input Language ➔ Malayalam / Hindi / English Output</span>
            Input audio stream can be captured in any language globally. The TOUCH AI translation pipeline converts the message into your chosen Output Braille language (Malayalam, Hindi, or English) before sending tactile vibration pulses to the ESP32 glove.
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
            ✓ Language preferences saved! Input supports any language, output configured for {outputLang === 'ml' ? 'Malayalam' : outputLang === 'hi' ? 'Hindi' : 'English'}.
          </div>
        )}
      </form>
    </div>
  );
};

export default LanguageSettingsScreen;

