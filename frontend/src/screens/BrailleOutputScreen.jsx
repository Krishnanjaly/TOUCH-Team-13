import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import brailleService from '../services/BrailleService';
import esp32Service from '../services/ESP32Service';
import BrailleDotDisplay from '../components/BrailleDotDisplay';
import FingerHandMap from '../components/FingerHandMap';
import { LanguageBadge } from '../components/StatusBadge';
import {
  Binary,
  Send,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Square,
  RotateCcw,
  Globe,
  AlertTriangle,
  Sliders,
} from 'lucide-react';

const BrailleOutputScreen = () => {
  const { screenParams, userProfile, outputLanguage, deviceState, saveCommunicationSession } = useApp();

  const textToEncode = screenParams.text || '';
  const outputLang = screenParams.outputLanguage || outputLanguage;

  const [selectedSystem, setSelectedSystem] = useState(
    outputLang === 'en' ? 'english' : (userProfile.brailleSystem || 'bharati')
  );

  useEffect(() => {
    setSelectedSystem(outputLang === 'en' ? 'english' : 'bharati');
  }, [outputLang]);
  const [currentCellIdx, setCurrentCellIdx] = useState(0);
  const [speedMultiplier, setSpeedMultiplier] = useState(userProfile.readingSpeedMultiplier || 1.0);
  const [vibrationDurationMs, setVibrationDurationMs] = useState(userProfile.vibrationDurationMs || 1200);
  const [characterPauseMs, setCharacterPauseMs] = useState(userProfile.characterPauseMs || 450);

  const [seqState, setSeqState] = useState({
    isPlaying: false,
    isPaused: false,
    currentIndex: 0,
    totalCells: 0,
  });
  const [transmissionStatus, setTransmissionStatus] = useState(null);
  const [transmissionError, setTransmissionError] = useState(null);

  useEffect(() => {
    const unsub = esp32Service.subscribeSequence((snap) => {
      setSeqState(snap);
      if (snap.isPlaying) {
        setCurrentCellIdx(snap.currentIndex);
      }
    });
    return () => {
      unsub();
      esp32Service.stopSequence();
    };
  }, []);

  const encoded = useMemo(
    () =>
      brailleService.encodeText(textToEncode, {
        system: selectedSystem,
        language: outputLang,
      }),
    [textToEncode, selectedSystem, outputLang]
  );

  const brailleCells = encoded.cells;

  useEffect(() => {
    setCurrentCellIdx(0);
  }, [textToEncode, selectedSystem]);

  const activeCell = brailleCells[currentCellIdx] || {
    char: '-',
    pattern: [0, 0, 0, 0, 0, 0],
    activeDots: [],
    motors: [],
    unicode: '⠀',
    role: 'empty',
  };

  const handlePlayAll = async () => {
    if (brailleCells.length === 0) return;
    setTransmissionError(null);
    setTransmissionStatus('Playing tactile Braille sequence on 6 vibration motors...');

    const res = await esp32Service.playBrailleSequence(brailleCells, {
      startIndex: currentCellIdx >= brailleCells.length - 1 ? 0 : currentCellIdx,
      vibrationDurationMs,
      characterPauseMs,
      speedMultiplier,
      onCellChange: (idx) => setCurrentCellIdx(idx),
    });

    if (res.success) {
      setTransmissionStatus(`Completed tactile delivery of ${brailleCells.length} Braille cells.`);
      await saveCommunicationSession({
        originalText: screenParams.originalText || textToEncode,
        simplifiedText: textToEncode,
        sourceLanguage: screenParams.sourceLanguage || outputLang,
        outputLanguage: outputLang,
        brailleSystem: selectedSystem,
        cellCount: brailleCells.length,
        transmittedToHardware: !deviceState.demoMode,
      });
    } else if (res.stopped) {
      setTransmissionStatus('Playback stopped. All motors switched off.');
    } else {
      setTransmissionError(res.error || 'Hardware communication failed.');
    }
  };

  const handleReplayCurrent = async () => {
    if (!brailleCells.length) return;
    setTransmissionError(null);
    const effectiveDur = Math.round(vibrationDurationMs / speedMultiplier);
    const res = await esp32Service.sendBraillePattern(activeCell.pattern, effectiveDur);
    if (res.success) {
      setTransmissionStatus(
        `Replayed "${activeCell.char}" (Dots: ${activeCell.activeDots.join(', ') || 'Space'}) for ${effectiveDur} ms.`
      );
    } else {
      setTransmissionError(res.error || 'Failed to transmit pattern.');
    }
  };

  const handlePauseResume = () => {
    if (seqState.isPaused) {
      esp32Service.resumeSequence();
      setTransmissionStatus('Resumed tactile playback.');
    } else {
      esp32Service.pauseSequence();
      setTransmissionStatus('Paused tactile playback. Motors off.');
    }
  };

  const handleStop = async () => {
    await esp32Service.stopSequence();
    setTransmissionStatus('Playback stopped. All motors off.');
  };

  const handleStep = async (nextIdx) => {
    if (seqState.isPlaying) {
      await esp32Service.stopSequence();
    }
    setCurrentCellIdx(Math.max(0, Math.min(brailleCells.length - 1, nextIdx)));
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Binary className="w-6 h-6 text-cyan-400" />
          <span>Braille Output & 6-Motor Tactile Playback</span>
        </h2>
        <p className="text-xs text-slate-400">
          Verified {selectedSystem === 'bharati' ? 'Bharati' : 'English'} 6-dot Braille encoding mapped to 6 finger vibration motors.
        </p>
      </div>

      {/* Config Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-3">
          <LanguageBadge label={outputLang.toUpperCase()} code={outputLang} type="Output" />

          <div className="flex items-center gap-1.5 text-xs">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => setSelectedSystem('bharati')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  selectedSystem === 'bharati' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400'
                }`}
              >
                Bharati Braille
              </button>
              <button
                onClick={() => setSelectedSystem('english')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  selectedSystem === 'english' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400'
                }`}
              >
                English Braille
              </button>
            </div>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-400">
          {brailleCells.length} Tactile Cells
        </div>
      </div>

      {/* Text & Unicode Strip */}
      {textToEncode ? (
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase">Encoded Message</div>
          <div className="text-sm font-semibold text-slate-100">{textToEncode}</div>
          <div className="text-lg font-mono text-cyan-400 tracking-widest break-all">
            {encoded.unicodeText}
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
          No message loaded. Start from Communication, Live Speech, or AI Message Processing.
        </div>
      )}

      {/* Explicit Unsupported Character Alert */}
      {encoded.hasUnsupported && (
        <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-700 text-amber-200 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <strong>Unsupported Characters Skipped (never faked):</strong>{' '}
            {encoded.unsupportedCharacters.map((u) => `"${u.char}" (${u.codePoint})`).join(', ')}
          </div>
        </div>
      )}

      {/* Character Selector Slider */}
      {brailleCells.length > 0 && (
        <>
          <div className="bg-slate-950 border border-slate-800 p-4 rounded-3xl shadow-xl flex items-center justify-between gap-4">
            <button
              aria-label="Previous Braille cell"
              onClick={() => handleStep(currentCellIdx - 1)}
              disabled={currentCellIdx === 0}
              className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="flex items-center gap-3">
                <span className="text-3xl font-black text-slate-100">
                  {activeCell.char === ' ' ? 'SPACE' : activeCell.char}
                </span>
                <span className="text-3xl text-cyan-400 font-mono">{activeCell.unicode}</span>
              </div>
              <span className="text-xs text-slate-400 font-mono mt-1">
                Cell {currentCellIdx + 1} of {brailleCells.length} • {activeCell.role}
              </span>
            </div>

            <button
              aria-label="Next Braille cell"
              onClick={() => handleStep(currentCellIdx + 1)}
              disabled={currentCellIdx >= brailleCells.length - 1}
              className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex flex-col items-center justify-center p-4 bg-slate-900/60 border border-slate-800 rounded-3xl shadow-xl">
              <BrailleDotDisplay pattern={activeCell.pattern} size="large" />
            </div>

            <div className="md:col-span-2">
              <FingerHandMap
                activePattern={
                  deviceState.motorsStatus.some(Boolean)
                    ? deviceState.motorsStatus.map((v) => (v ? 1 : 0))
                    : activeCell.pattern
                }
              />
            </div>
          </div>

          {/* Reading Speed & Timing Inline Controls */}
          <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span className="flex items-center gap-1"><Sliders className="w-3.5 h-3.5 text-cyan-400" /> Speed</span>
                <span className="font-mono text-cyan-400">{speedMultiplier.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={speedMultiplier}
                onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span>Pulse Duration</span>
                <span className="font-mono text-cyan-400">{vibrationDurationMs} ms</span>
              </div>
              <input
                type="range"
                min={300}
                max={2500}
                step={100}
                value={vibrationDurationMs}
                onChange={(e) => setVibrationDurationMs(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-semibold mb-1">
                <span>Char Pause</span>
                <span className="font-mono text-cyan-400">{characterPauseMs} ms</span>
              </div>
              <input
                type="range"
                min={150}
                max={1500}
                step={50}
                value={characterPauseMs}
                onChange={(e) => setCharacterPauseMs(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Playback Controls */}
          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-2xl space-y-4">
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handlePlayAll}
                disabled={seqState.isPlaying}
                className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-extrabold text-sm shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{seqState.isPlaying ? 'PLAYING SEQUENCE...' : 'PLAY FULL MESSAGE ON GLOVE'}</span>
              </button>

              <button
                onClick={handlePauseResume}
                disabled={!seqState.isPlaying}
                className="py-4 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {seqState.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                <span>{seqState.isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                onClick={handleReplayCurrent}
                disabled={seqState.isPlaying}
                className="py-4 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Cell</span>
              </button>

              <button
                onClick={handleStop}
                className="py-4 px-5 rounded-2xl bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </button>
            </div>

            {transmissionStatus && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-cyan-300 text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{transmissionStatus}</span>
              </div>
            )}

            {transmissionError && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-xs font-semibold text-rose-200 text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{transmissionError}</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default BrailleOutputScreen;
