import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import nodeMCUService from '../services/NodeMCUService';
import { ConnectionStatusBadge } from '../components/StatusBadge';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Server,
} from 'lucide-react';

const GloveConnectionScreen = () => {
  const { deviceState, demoMode, toggleDemoMode, registerDevice } = useApp();
  const [ipInput, setIpInput] = useState(deviceState.ipAddress || '192.168.4.1');
  const [isScanning, setIsScanning] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (deviceState.ipAddress) {
      setIpInput(deviceState.ipAddress);
    }
  }, [deviceState.ipAddress]);

  const handleConnect = async () => {
    setIsScanning(true);
    setTestResult(null);
    nodeMCUService.setIpAddress(ipInput);
    const res = await nodeMCUService.connect();
    setIsScanning(false);
    setTestResult(res);

    await registerDevice({
      ipAddress: ipInput,
      mode: demoMode ? 'demo' : 'hardware',
      connected: Boolean(res.success),
    });
  };

  const handleDisconnect = async () => {
    await nodeMCUService.disconnect();
    setTestResult({ success: true, message: 'Disconnected from TOUCH Glove' });
    await registerDevice({
      ipAddress: ipInput,
      mode: demoMode ? 'demo' : 'hardware',
      connected: false,
    });
  };

  const handleTestPing = async () => {
    setIsScanning(true);
    nodeMCUService.setIpAddress(ipInput);
    const status = await nodeMCUService.getDeviceStatus();
    setIsScanning(false);
    setTestResult({
      success: status.connected,
      message: status.connected
        ? `NodeMCU Ping OK (${status.demoMode ? 'Demo' : 'Hardware'})! Signal: ${status.signalStrength ?? 'N/A'} dBm${status.batteryLevel !== null && status.batteryLevel !== undefined ? `, Battery: ${status.batteryLevel}%` : ''}`
        : `NodeMCU ping failed: ${status.error || 'Check Wi-Fi connection and ESP8266 IP.'}`,
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Wifi className="w-6 h-6 text-cyan-400" />
          <span>Glove NodeMCU Wi-Fi Connection</span>
        </h2>
        <p className="text-xs text-slate-400">
          Hardware Communication Layer • NodeMCU ESP8266 Wi-Fi REST API
        </p>
      </div>

      <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl shadow-xl">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
          Hardware Communication Architecture
        </h3>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-xs font-semibold">
          <div className="p-3 rounded-2xl bg-cyan-950/80 border border-cyan-800 text-cyan-300 w-full sm:w-auto flex-1">
            TOUCH Web App
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 rotate-90 sm:rotate-0" />
          <div className="p-3 rounded-2xl bg-blue-950/80 border border-blue-800 text-blue-300 w-full sm:w-auto flex-1">
            Wi-Fi (AP / STA)
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 rotate-90 sm:rotate-0" />
          <div className="p-3 rounded-2xl bg-indigo-950/80 border border-indigo-800 text-indigo-300 w-full sm:w-auto flex-1">
            NodeMCU ESP8266
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 rotate-90 sm:rotate-0" />
          <div className="p-3 rounded-2xl bg-purple-950/80 border border-purple-800 text-purple-300 w-full sm:w-auto flex-1">
            MOSFET Motor Driver
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 rotate-90 sm:rotate-0" />
          <div className="p-3 rounded-2xl bg-pink-950/80 border border-pink-800 text-pink-300 w-full sm:w-auto flex-1">
            6 Vibration Motors
          </div>
        </div>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <span className="text-sm font-bold text-slate-200 uppercase tracking-wider">
            Connection Controls
          </span>
          <ConnectionStatusBadge
            connected={deviceState.connected}
            ipAddress={deviceState.ipAddress}
            demoMode={demoMode}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              NodeMCU Target IP Address
            </label>
            <input
              type="text"
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="e.g. 192.168.4.1"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-mono text-sm focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Operation Mode
            </label>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTestResult(null);
                  toggleDemoMode(!demoMode);
                }}
                className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  demoMode
                    ? 'bg-amber-950 border-amber-600 text-amber-300'
                    : 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                }`}
              >
                {demoMode ? '✨ Demo Simulation Mode ON' : '🔌 Physical ESP8266 Hardware Mode'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={handleConnect}
            disabled={isScanning}
            className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {isScanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
            <span>{deviceState.connected ? 'Reconnect & Register' : 'Connect to Glove'}</span>
          </button>

          <button
            onClick={handleTestPing}
            disabled={isScanning}
            className="py-3 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Test Ping</span>
          </button>

          {deviceState.connected && (
            <button
              onClick={handleDisconnect}
              className="py-3 px-5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <WifiOff className="w-4 h-4" />
              <span>Disconnect</span>
            </button>
          )}
        </div>

        {testResult && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-3 ${
              testResult.success
                ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/80 border-rose-800 text-rose-300'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            )}
            <span>{testResult.message || testResult.error || (testResult.success ? 'Action successful' : 'Action failed')}</span>
          </div>
        )}
      </div>

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-400" />
            <span>NodeMCU ESP8266 REST API Contract</span>
          </h3>
          <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
            firmware/TOUCH_NodeMCU.ino
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px]">
              <tr>
                <th className="p-3 rounded-l-xl">Method</th>
                <th className="p-3">Endpoint</th>
                <th className="p-3">Payload / Request</th>
                <th className="p-3 rounded-r-xl">Target Function</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              <tr>
                <td className="p-3 font-bold text-emerald-400">GET</td>
                <td className="p-3 text-cyan-300">/status</td>
                <td className="p-3 text-slate-400">None</td>
                <td className="p-3 text-slate-200">Connection, RSSI, battery & motor state</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-blue-400">POST</td>
                <td className="p-3 text-cyan-300">/braille</td>
                <td className="p-3 text-slate-400">{`{ "pattern": [1,0,1,0,0,0], "duration": 1200 }`}</td>
                <td className="p-3 text-slate-200">Activate 6-dot tactile motors safely</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-emerald-400">GET</td>
                <td className="p-3 text-cyan-300">/sensors</td>
                <td className="p-3 text-slate-400">None</td>
                <td className="p-3 text-slate-200">Flex array, MPU6050 accel/gyro & IR proximity</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-blue-400">POST</td>
                <td className="p-3 text-cyan-300">/motor/test</td>
                <td className="p-3 text-slate-400">{`{ "motor": 1, "duration": 1000 }`}</td>
                <td className="p-3 text-slate-200">Individual motor test pulse (1..6)</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-rose-400">POST</td>
                <td className="p-3 text-cyan-300">/motor/stop</td>
                <td className="p-3 text-slate-400">{`{}`}</td>
                <td className="p-3 text-slate-200">Immediate emergency motor shutoff</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-blue-400">POST</td>
                <td className="p-3 text-cyan-300">/config</td>
                <td className="p-3 text-slate-400">{`{ "defaultDurationMs": 1200, "intensity": "High" }`}</td>
                <td className="p-3 text-slate-200">Update ESP8266 duration & PWM intensity</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GloveConnectionScreen;
