import React from 'react';
import { useApp } from '../context/AppContext';
import { ConnectionStatusBadge } from '../components/StatusBadge';
import { 
  Radio, 
  GraduationCap, 
  BookOpen, 
  Cpu, 
  Globe, 
  Binary, 
  Award, 
  Target, 
  Activity, 
  Sparkles,
  ChevronRight,
  Wifi
} from 'lucide-react';
import { SUPPORTED_OUTPUT_LANGUAGES, INPUT_OPTIONS } from '../services/LanguageService';

const HomeScreen = () => {
  const { userProfile, deviceState, learningStats, navigateTo } = useApp();

  const activeInputLangObj = INPUT_OPTIONS.find(l => l.code === userProfile.preferredInputLang) || { name: 'Any Language (Auto Detect)', flag: '✨' };
  const activeOutputLangObj = SUPPORTED_OUTPUT_LANGUAGES.find(l => l.code === userProfile.preferredOutputLang) || { name: 'Malayalam', flag: '🌴' };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Welcome Banner & Connection Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              TOUCH Assistive System
            </span>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
              NodeMCU Wi-Fi
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            Welcome, {userProfile.name}
          </h1>
          <p className="text-xs text-slate-400">
            Tactile Output Using Contextual Hand Braille • Active Mode: Deafblind Communication
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <ConnectionStatusBadge
            connected={deviceState.connected}
            ipAddress={deviceState.ipAddress}
            demoMode={deviceState.demoMode}
          />
          <button
            onClick={() => navigateTo('glove_connection')}
            className="text-xs font-semibold text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Manage Connection ({deviceState.ipAddress})</span>
          </button>
        </div>
      </div>

      {/* 4 Main Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* COMMUNICATION CARD */}
        <button
          onClick={() => navigateTo('communication')}
          className="p-5 rounded-3xl bg-gradient-to-br from-cyan-950/90 via-slate-900 to-slate-950 border border-cyan-500/40 hover:border-cyan-400 text-left transition-all duration-300 hover:shadow-2xl hover:shadow-cyan-950/50 group cursor-pointer relative overflow-hidden"
        >
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all" />
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-2xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              <Radio className="w-7 h-7 animate-pulse" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950 border border-cyan-800 px-2.5 py-1 rounded-full flex items-center gap-1">
              Primary Flow <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
            COMMUNICATION
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            "Start receiving speech" • Auto mic capture, AI simplification, and NodeMCU 6-motor Braille output.
          </p>
        </button>

        {/* TRAINING CARD */}
        <button
          onClick={() => navigateTo('finger_braille_training')}
          className="p-5 rounded-3xl bg-gradient-to-br from-blue-950/90 via-slate-900 to-slate-950 border border-blue-500/40 hover:border-blue-400 text-left transition-all duration-300 hover:shadow-2xl hover:shadow-blue-950/50 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-2xl bg-blue-500/20 text-blue-300 border border-blue-500/30">
              <GraduationCap className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400 bg-blue-950 border border-blue-800 px-2.5 py-1 rounded-full flex items-center gap-1">
              Learn <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 group-hover:text-blue-300 transition-colors">
            TRAINING
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            "Learn Finger Braille" • Character by character guide with dot configuration visuals.
          </p>
        </button>

        {/* PRACTICE CARD */}
        <button
          onClick={() => navigateTo('practice_mode')}
          className="p-5 rounded-3xl bg-gradient-to-br from-purple-950/90 via-slate-900 to-slate-950 border border-purple-500/40 hover:border-purple-400 text-left transition-all duration-300 hover:shadow-2xl hover:shadow-purple-950/50 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
              <BookOpen className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950 border border-purple-800 px-2.5 py-1 rounded-full flex items-center gap-1">
              Interactive <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
            PRACTICE
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            "Practise Braille patterns" • Flex sensor finger movement detection with immediate feedback.
          </p>
        </button>

        {/* DEVICE CARD */}
        <button
          onClick={() => navigateTo('device_settings')}
          className="p-5 rounded-3xl bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-950 border border-emerald-500/40 hover:border-emerald-400 text-left transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-950/50 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Cpu className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 border border-emerald-800 px-2.5 py-1 rounded-full flex items-center gap-1">
              Diagnostics <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
            DEVICE
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            "Manage TOUCH Glove" • Test 6 vibration motors, flex sensors, IR detection, and NodeMCU Wi-Fi status.
          </p>
        </button>
      </div>

      {/* Selected System Configuration Banner */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800/80 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <span>Active System Configuration</span>
          </h3>
          <button
            onClick={() => navigateTo('language_settings')}
            className="text-xs text-cyan-400 hover:underline font-medium cursor-pointer"
          >
            Change Settings
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-medium mb-1">Input Language</div>
            <div className="font-bold text-slate-100 flex items-center gap-1.5 text-sm">
              <span>{activeInputLangObj.flag}</span>
              <span>{activeInputLangObj.name}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-medium mb-1">Output Language & Braille</div>
            <div className="font-bold text-slate-100 flex items-center gap-1.5 text-sm">
              <span>{activeOutputLangObj.flag}</span>
              <span>{activeOutputLangObj.name} – {userProfile.brailleSystem === 'bharati' ? 'Bharati Braille' : 'English Braille'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-medium mb-1">Glove Hardware Status</div>
            <div className="font-bold text-emerald-400 flex items-center gap-1.5 text-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{deviceState.connected ? 'Connected (NodeMCU Wi-Fi)' : 'Disconnected'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Statistics Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>Finger Braille Learning Quick Statistics</span>
          </h3>
          <button
            onClick={() => navigateTo('learning_progress')}
            className="text-xs text-indigo-400 hover:underline font-medium cursor-pointer"
          >
            View Detailed Progress
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-center">
            <Award className="w-5 h-5 text-cyan-400 mx-auto mb-1" />
            <div className="text-xl font-black text-slate-100">{learningStats.charactersLearned}</div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">Characters Learned</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-center">
            <BookOpen className="w-5 h-5 text-blue-400 mx-auto mb-1" />
            <div className="text-xl font-black text-slate-100">{learningStats.practiceSessions}</div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">Practice Sessions</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-center">
            <Target className="w-5 h-5 text-purple-400 mx-auto mb-1" />
            <div className="text-xl font-black text-emerald-400">{learningStats.accuracy}%</div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">Average Accuracy</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-center">
            <Sparkles className="w-5 h-5 text-pink-400 mx-auto mb-1" />
            <div className="text-sm font-black text-cyan-300 uppercase mt-1">{userProfile.learningLevel}</div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">Current Level</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeScreen;
