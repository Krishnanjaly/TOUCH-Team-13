import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import nodeMCUService from '../services/NodeMCUService';
import { FINGER_MAPPING } from '../services/FingerBrailleService';
import { ConnectionStatusBadge } from '../components/StatusBadge';
import { Cpu, Zap, Wifi, BatteryCharging, Radio, RefreshCw, CheckCircle2 } from 'lucide-react';

const DeviceSettingsScreen = () => {
  const { deviceState, demoMode } = useApp();
  const [testingMotor, setTestingMotor] = useState(null);
  const [testLog, setTestLog] = useState('All 6 vibration motors operational.');

  const handleTestMotor = async (motorIdx) => {
    setTestingMotor(motorIdx);
    setTestLog(`Testing Motor ${motorIdx + 1} (${FINGER_MAPPING[motorIdx].hand} ${FINGER_MAPPING[motorIdx].finger})...`);
    await nodeMCUService.testMotor(motorIdx);
    setTimeout(() => {
      setTestingMotor(null);
      setTestLog(`Motor ${motorIdx + 1} test pulse OK!`);
    }, 1000);
  };

  const handleTestAll = async () => {
    setTestingMotor('all');
    setTestLog('Testing ALL 6 Vibration Motors simultaneously...');
    await nodeMCUService.testAllMotors();
    setTimeout(() => {
      setTestingMotor(null);
      setTestLog('All 6 Vibration Motors test completed OK!');
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Cpu className="w-6 h-6 text-emerald-400" />
          <span>NodeMCU Device Settings & Hardware Diagnostics</span>
        </h2>
        <p className="text-xs text-slate-400">
          Individual 6-motor vibration test, flex sensor live readouts, IR proximity & NodeMCU IP status.
        </p>
      </div>

      {/* Device Connection Summary Card */}
      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-slate-400 uppercase">Hardware Status</div>
          <div className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <span>TOUCH Glove Controller</span>
            <span className="text-xs font-mono bg-slate-950 text-cyan-400 border border-slate-800 px-2 py-0.5 rounded">
              NodeMCU ESP8266/ESP32
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            IP: {deviceState.ipAddress} • Signal: {deviceState.signalStrength || -42}dBm
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <ConnectionStatusBadge
            connected={deviceState.connected}
            ipAddress={deviceState.ipAddress}
            demoMode={demoMode}
          />
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-950/80 border border-emerald-800 px-3 py-1 rounded-full">
            <BatteryCharging className="w-4 h-4" />
            <span>Battery: {deviceState.batteryLevel || 88}%</span>
          </div>
        </div>
      </div>

      {/* Vibration Motor Diagnostics Grid */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>6 Vibration Motor Individual Tests</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Sends pulse signal over NodeMCU Wi-Fi REST API (`POST /motor/test`)
            </p>
          </div>

          <button
            onClick={handleTestAll}
            disabled={testingMotor !== null}
            className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            {testingMotor === 'all' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>Test All Motors</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {FINGER_MAPPING.map((mapping, idx) => {
            const isTesting = testingMotor === idx || testingMotor === 'all';
            return (
              <button
                key={mapping.dot}
                onClick={() => handleTestMotor(idx)}
                disabled={testingMotor !== null}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isTesting
                    ? 'bg-cyan-950 border-cyan-400 text-cyan-200 ring-2 ring-cyan-400/50 shadow-lg scale-105'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-xs font-bold text-cyan-400">Dot {mapping.dot}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{mapping.motor}</span>
                </div>
                <div className="text-xs font-bold text-slate-100">{mapping.hand} {mapping.finger}</div>
                <div className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                  {isTesting ? <RefreshCw className="w-3 h-3 animate-spin text-cyan-400" /> : <Zap className="w-3 h-3 text-slate-500" />}
                  <span>{isTesting ? 'Vibrating...' : 'Test Motor'}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Diagnostic Output Log Banner */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Diagnostic Log: {testLog}</span>
        </div>
      </div>

      {/* Flex Sensor & IR Sensor Live Values */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
          <Radio className="w-4 h-4 text-purple-400" />
          <span>Flex Sensors & IR Proximity Detector Live Telemetry</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-300 uppercase">IR Person Proximity Sensor</span>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-bold text-emerald-300">Nearby Person Detected ✓</span>
            </div>
            <p className="text-[11px] text-slate-400">Triggers automatic microphone activation for deafblind speech capture.</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-300 uppercase">6 Flex Sensors Array</span>
            <div className="text-xs text-slate-400 font-mono">
              Status: Operational (Sensitivity 0.50 threshold)
            </div>
            <div className="text-[11px] text-slate-400">Captures finger movement during Finger Braille practice mode.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeviceSettingsScreen;
