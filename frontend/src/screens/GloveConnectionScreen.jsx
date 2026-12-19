import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import esp32Service from '../services/ESP32Service';
import { ConnectionStatusBadge } from '../components/StatusBadge';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Activity,
  Compass,
  BatteryCharging,
  Signal,
} from 'lucide-react';

const GloveConnectionScreen = () => {
  const { deviceState, demoMode, toggleDemoMode, registerDevice } = useApp();
  const [ipInput, setIpInput] = useState(deviceState.ipAddress || '192.168.4.1');
  const [isScanning, setIsScanning] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [isRunningDiag, setIsRunningDiag] = useState(false);
  const [diagReport, setDiagReport] = useState(null);

  useEffect(() => {
    if (deviceState.ipAddress) {
      setIpInput(deviceState.ipAddress);
    }
  }, [deviceState.ipAddress]);

  const handleConnect = async () => {
    setIsScanning(true);
    setTestResult(null);
    esp32Service.setIpAddress(ipInput);
    const res = await esp32Service.connect();
    setIsScanning(false);
    setTestResult(res);

    await registerDevice({
      ipAddress: ipInput,
      mode: demoMode ? 'demo' : 'hardware',
      connected: Boolean(res.success),
    });
  };

  const handleDisconnect = async () => {
    await esp32Service.disconnect();
    setTestResult({ success: true, message: 'Disconnected from TOUCH Glove' });
    await registerDevice({
      ipAddress: ipInput,
      mode: demoMode ? 'demo' : 'hardware',
      connected: false,
    });
  };

  const handleTestPing = async () => {
    setIsScanning(true);
    esp32Service.setIpAddress(ipInput);
    const status = await esp32Service.getDeviceStatus();
    setIsScanning(false);
    setTestResult({
      success: status.connected,
      message: status.connected
        ? `ESP32 Ping OK (${status.demoMode ? 'Demo' : 'Hardware'})! Signal: ${status.signalStrength ?? 'N/A'} dBm${status.batteryLevel !== null && status.batteryLevel !== undefined ? `, Battery: ${status.batteryLevel}%` : ''}`
        : `ESP32 ping failed: ${status.error || 'Check Wi-Fi connection and ESP32 IP.'}`,
    });
  };

  const handleRunDiagnostics = async () => {
    if (demoMode) {
      setDiagReport({
        tested: false,
        success: false,
        esp32Status: 'Not Tested (Demo Mode)',
        flexStatus: 'Not Tested',
        mpuStatus: 'Not Tested',
        motorStatus: 'Not Tested',
        ipAddress: ipInput || deviceState.ipAddress || 'Unknown',
        signalStrength: 'Unknown',
        batteryLevel: 'Unknown',
        message: 'Demo Simulation Mode is active. Switch to Physical ESP32 Hardware Mode to verify real glove hardware.',
      });
      return;
    }

    setIsRunningDiag(true);
    esp32Service.setIpAddress(ipInput);
    const statusRes = await esp32Service.getDeviceStatus();
    const sensorRes = statusRes.connected ? await esp32Service.getSensorData() : null;
    setIsRunningDiag(false);

    if (!statusRes.connected) {
      setDiagReport({
        tested: true,
        success: false,
        esp32Status: 'Disconnected',
        flexStatus: 'Not Tested',
        mpuStatus: 'Not Tested',
        motorStatus: 'Not Tested',
        ipAddress: ipInput || deviceState.ipAddress || 'Unknown',
        signalStrength: 'Unknown',
        batteryLevel: 'Unknown',
        message: `ESP32 unreachable: ${statusRes.error || 'Verify Wi-Fi connection and target IP.'}`,
      });
      return;
    }

    const rawFlex = Array.isArray(sensorRes?.rawFlex10)
      ? sensorRes.rawFlex10
      : Array.isArray(sensorRes?.rawFlex)
        ? sensorRes.rawFlex
        : [];
    const validFlexCount = rawFlex.filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).length;
    const flexStatus = sensorRes?.error
      ? 'Sensor Read Error'
      : validFlexCount >= 10
        ? '10 / 10 Channels Active'
        : validFlexCount > 0
          ? `${validFlexCount} / 10 Active (${10 - validFlexCount} Unmapped)`
          : 'Not Tested';

    const mpuStatus = sensorRes?.error
      ? 'Not Tested'
      : sensorRes?.mpu6050?.available
        ? 'Accel & Gyro Online'
        : 'Unavailable (Not Detected)';

    const motorsArr = Array.isArray(statusRes.motors) ? statusRes.motors : [];
    const motorStatus = motorsArr.length === 6 ? '6 / 6 Channels Ready' : 'Unknown';

    const rssiVal = statusRes.rssi ?? statusRes.signalStrength;
    const batVal = statusRes.battery ?? statusRes.batteryLevel;

    setDiagReport({
      tested: true,
      success: true,
      esp32Status: 'Connected',
      flexStatus,
      mpuStatus,
      motorStatus,
      ipAddress: statusRes.ipAddress || ipInput || 'Unknown',
      signalStrength: rssiVal !== null && rssiVal !== undefined ? `${rssiVal} dBm` : 'Unknown',
      batteryLevel: batVal !== null && batVal !== undefined ? `${batVal}%` : 'Unknown',
      message: `Hardware diagnostics completed at ${new Date().toLocaleTimeString()}.`,
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Wifi className="w-6 h-6 text-cyan-400" />
          <span>Glove ESP32 Wi-Fi Connection</span>
        </h2>
        <p className="text-xs text-slate-400">
          Hardware Communication Layer • ESP32 Wi-Fi REST API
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
            ESP32 Controller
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
              ESP32 Target IP Address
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
                {demoMode ? '✨ Demo Simulation Mode ON' : '🔌 Physical ESP32 Hardware Mode'}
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

      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>HARDWARE STATUS &amp; DIAGNOSTICS</span>
          </h3>
          <span className="text-[10px] font-mono bg-slate-950 border border-slate-800 text-slate-400 px-2.5 py-0.5 rounded-full">
            {demoMode ? 'Demo Mode' : diagReport?.tested ? 'Verified' : 'Not Tested'}
          </span>
        </div>

        {/* 4 Compact Hardware Status Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              title: 'ESP32 Controller',
              subtitle: 'Wi-Fi Connection',
              icon: Wifi,
              iconClass: 'text-cyan-400',
              value: diagReport
                ? diagReport.esp32Status
                : demoMode
                  ? 'Not Tested (Demo)'
                  : deviceState.connected
                    ? 'Connected'
                    : 'Disconnected',
              ok: diagReport ? diagReport.esp32Status === 'Connected' : !demoMode && deviceState.connected,
            },
            {
              title: 'Flex Sensors',
              subtitle: '10 Sensor Channels',
              icon: Activity,
              iconClass: 'text-blue-400',
              value: diagReport ? diagReport.flexStatus : 'Not Tested',
              ok: Boolean(diagReport?.flexStatus && diagReport.flexStatus.includes('Active')),
            },
            {
              title: 'MPU6050',
              subtitle: 'Accel & Gyroscope',
              icon: Compass,
              iconClass: 'text-purple-400',
              value: diagReport ? diagReport.mpuStatus : 'Not Tested',
              ok: diagReport?.mpuStatus === 'Accel & Gyro Online',
            },
            {
              title: 'Vibration Motors',
              subtitle: '6 Motor Channels',
              icon: Zap,
              iconClass: 'text-emerald-400',
              value: diagReport ? diagReport.motorStatus : 'Not Tested',
              ok: diagReport?.motorStatus === '6 / 6 Channels Ready',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${card.iconClass}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">{card.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{card.subtitle}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                    card.ok
                      ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {card.value}
                </span>
              </div>
            );
          })}
        </div>

        {/* Compact Connection Information */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Connection Information
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between sm:block">
              <span className="text-slate-400 flex items-center gap-1.5 text-[11px]">
                <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                ESP32 IP Address
              </span>
              <span className="font-mono font-bold text-slate-100 sm:mt-1 sm:block">
                {diagReport?.ipAddress || deviceState.ipAddress || ipInput || 'Unknown'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between sm:block">
              <span className="text-slate-400 flex items-center gap-1.5 text-[11px]">
                <Signal className="w-3.5 h-3.5 text-blue-400" />
                Wi-Fi Signal Strength
              </span>
              <span className="font-mono font-bold text-slate-100 sm:mt-1 sm:block">
                {diagReport
                  ? diagReport.signalStrength
                  : !demoMode && deviceState.connected && deviceState.signalStrength !== null && deviceState.signalStrength !== undefined
                    ? `${deviceState.signalStrength} dBm`
                    : 'Unknown'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between sm:block">
              <span className="text-slate-400 flex items-center gap-1.5 text-[11px]">
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                Battery Percentage
              </span>
              <span className="font-mono font-bold text-slate-100 sm:mt-1 sm:block">
                {diagReport
                  ? diagReport.batteryLevel
                  : !demoMode && deviceState.connected && deviceState.batteryLevel !== null && deviceState.batteryLevel !== undefined
                    ? `${deviceState.batteryLevel}%`
                    : 'Unknown'}
              </span>
            </div>
          </div>
        </div>

        {/* Run Hardware Diagnostics Action */}
        <button
          type="button"
          onClick={handleRunDiagnostics}
          disabled={isRunningDiag}
          className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRunningDiag ? 'animate-spin' : ''}`} />
          <span>{isRunningDiag ? 'Running Hardware Diagnostics...' : 'Run Hardware Diagnostics'}</span>
        </button>

        {diagReport?.message && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
              diagReport.success
                ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
                : 'bg-amber-950/60 border-amber-800 text-amber-200'
            }`}
          >
            {diagReport.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{diagReport.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default GloveConnectionScreen;
