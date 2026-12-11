import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import nodeMCUService from '../services/NodeMCUService';
import fingerBrailleService, { FINGER_MAPPING } from '../services/FingerBrailleService';
import { ConnectionStatusBadge } from '../components/StatusBadge';
import {
  Cpu,
  Zap,
  BatteryCharging,
  Radio,
  RefreshCw,
  CheckCircle2,
  AlertOctagon,
  Compass,
  Sliders,
  AlertTriangle,
} from 'lucide-react';

const DeviceSettingsScreen = () => {
  const { deviceState, demoMode, registerDevice } = useApp();
  const [testingMotor, setTestingMotor] = useState(null);
  const [testLog, setTestLog] = useState('Ready. Select a motor or refresh live sensors.');
  const [polling, setPolling] = useState(false);
  const [flexThreshold, setFlexThreshold] = useState(
    fingerBrailleService.getCalibration().thresholds[0] ?? 0.5
  );
  const [sensorMapping, setSensorMapping] = useState(fingerBrailleService.getSensorMapping());

  const refreshSensors = async () => {
    setPolling(true);
    const res = await nodeMCUService.getSensorData();
    setPolling(false);
    if (res.error) {
      setTestLog(`Sensor read failed: ${res.error}`);
    } else {
      setTestLog(
        res.demoMode
          ? 'Demo telemetry refreshed.'
          : 'Live ESP8266 flex, MPU6050 & IR sensor telemetry refreshed.'
      );
    }
  };

  useEffect(() => {
    refreshSensors();
  }, [demoMode]);

  const handleTestMotor = async (motorIdx) => {
    setTestingMotor(motorIdx);
    setTestLog(`Testing M${motorIdx + 1} (${FINGER_MAPPING[motorIdx].hand} ${FINGER_MAPPING[motorIdx].finger})...`);
    const res = await nodeMCUService.testMotor(motorIdx, 1000);
    setTimeout(() => {
      setTestingMotor(null);
      setTestLog(
        res.success
          ? `M${motorIdx + 1} test pulse completed (${res.mode}).`
          : `M${motorIdx + 1} test failed: ${res.error}`
      );
    }, 1000);
  };

  const handleTestAll = async () => {
    setTestingMotor('all');
    setTestLog('Testing ALL 6 vibration motors simultaneously...');
    const res = await nodeMCUService.testAllMotors(1500);
    setTimeout(() => {
      setTestingMotor(null);
      setTestLog(
        res.success
          ? `All 6 vibration motors test completed (${res.mode}).`
          : `Test failed: ${res.error}`
      );
    }, 1500);
  };

  const handleEmergencyStop = async () => {
    setTestingMotor(null);
    const res = await nodeMCUService.stopAllMotors();
    setTestLog(res.success ? 'All motors stopped immediately.' : `Stop command failed: ${res.error}`);
  };

  const handleCalibrateRelaxed = async () => {
    const data = await nodeMCUService.getSensorData();
    const raw = data.rawFlex || data.flexSensors || deviceState.rawFlexSensors;
    fingerBrailleService.calibrateRelaxed(raw);
    const cal = fingerBrailleService.getCalibration();
    await registerDevice({ flexCalibration: cal, sensorMapping });
    setTestLog(`Relaxed baseline calibrated: [${cal.min.join(', ')}]`);
  };

  const handleCalibrateFlexed = async () => {
    const data = await nodeMCUService.getSensorData();
    const raw = data.rawFlex || data.flexSensors || deviceState.rawFlexSensors;
    fingerBrailleService.calibrateFlexed(raw);
    const cal = fingerBrailleService.getCalibration();
    await registerDevice({ flexCalibration: cal, sensorMapping });
    setTestLog(`Flexed peak calibrated: [${cal.max.join(', ')}]`);
  };

  const handleThresholdChange = async (val) => {
    setFlexThreshold(val);
    fingerBrailleService.setGlobalThreshold(val);
    await registerDevice({ flexCalibration: fingerBrailleService.getCalibration(), sensorMapping });
  };

  const handleMappingChange = async (dotIdx, channelIdx) => {
    const next = [...sensorMapping];
    next[dotIdx] = Number(channelIdx);
    setSensorMapping(next);
    fingerBrailleService.setSensorMapping(next);
    await registerDevice({ sensorMapping: next });
  };

  const mpu = deviceState.mpu6050 || { available: false };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-slate-100 flex items-center gap-2">
          <Cpu className="w-6 h-6 text-emerald-400" />
          <span>NodeMCU Device Settings & Hardware Diagnostics</span>
        </h2>
        <p className="text-xs text-slate-400">
          6-motor testing, emergency stop, flex sensor calibration, MPU6050 orientation & IR proximity telemetry.
        </p>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-3xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-slate-400 uppercase">Hardware Status</div>
          <div className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <span>TOUCH Glove Controller</span>
            <span className="text-xs font-mono bg-slate-950 text-cyan-400 border border-slate-800 px-2 py-0.5 rounded">
              NodeMCU ESP8266
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            IP: {deviceState.ipAddress} • Signal: {deviceState.signalStrength ?? 'N/A'} dBm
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
            <span>
              Battery: {deviceState.batteryLevel !== null && deviceState.batteryLevel !== undefined ? `${deviceState.batteryLevel}%` : 'Not monitored'}
            </span>
          </div>
        </div>
      </div>

      {/* 6 Vibration Motors */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>6 Vibration Motor Diagnostics</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Calls <code className="font-mono">POST /motor/test</code> and <code className="font-mono">POST /motor/stop</code>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestAll}
              disabled={testingMotor !== null}
              className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {testingMotor === 'all' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              <span>Test All</span>
            </button>
            <button
              onClick={handleEmergencyStop}
              className="py-2.5 px-4 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <AlertOctagon className="w-4 h-4" />
              <span>Stop All</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {FINGER_MAPPING.map((mapping, idx) => {
            const isTesting = testingMotor === idx || testingMotor === 'all' || deviceState.motorsStatus[idx];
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

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{testLog}</span>
        </div>
      </div>

      {/* Live Sensors: IR + MPU6050 + Flex Calibration */}
      <div className="bg-slate-900/70 border border-slate-800 p-5 rounded-3xl shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Radio className="w-4 h-4 text-purple-400" />
            <span>Live Telemetry: IR Proximity, MPU6050 & Flex Array</span>
          </h3>
          <button
            onClick={refreshSensors}
            disabled={polling}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-cyan-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${polling ? 'animate-spin' : ''}`} />
            <span>Refresh Sensors</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* IR Proximity */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase">IR Proximity Sensor</span>
              {demoMode && (
                <button
                  type="button"
                  onClick={() => nodeMCUService.setSimulatedIRProximity(!deviceState.irPersonDetected)}
                  className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300 cursor-pointer"
                >
                  Toggle Sim
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  deviceState.irPersonDetected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                }`}
              />
              <span className={`text-sm font-bold ${deviceState.irPersonDetected ? 'text-emerald-300' : 'text-slate-400'}`}>
                {deviceState.irPersonDetected ? 'Nearby Person / Object Detected' : 'No Proximity Trigger'}
              </span>
            </div>
            {deviceState.irDistanceCm !== null && deviceState.irDistanceCm !== undefined && (
              <div className="text-[11px] font-mono text-slate-400">
                Estimated Distance: {deviceState.irDistanceCm} cm
              </div>
            )}
            <p className="text-[11px] text-slate-500">
              Note: IR provides proximity detection only; it does not identify speakers or trigger audio recording without user consent.
            </p>
          </div>

          {/* MPU6050 */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-blue-400" />
                <span>MPU6050 Accel & Gyro</span>
              </span>
              {demoMode && (
                <button
                  type="button"
                  onClick={() =>
                    nodeMCUService.setSimulatedMPU6050(
                      { x: 0.12, y: -0.08, z: 9.78 },
                      { x: 0.02, y: 0.01, z: -0.01 }
                    )
                  }
                  className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300 cursor-pointer"
                >
                  Simulate IMU
                </button>
              )}
            </div>

            {mpu.available ? (
              <div className="space-y-1 text-xs font-mono">
                <div className="text-cyan-300 font-semibold">Orientation: {mpu.orientation}</div>
                <div className="text-slate-400">
                  Accel (m/s²): X {Number(mpu.accel?.x || 0).toFixed(2)} | Y {Number(mpu.accel?.y || 0).toFixed(2)} | Z {Number(mpu.accel?.z || 0).toFixed(2)}
                </div>
                <div className="text-slate-400">
                  Gyro (°/s): X {Number(mpu.gyro?.x || 0).toFixed(2)} | Y {Number(mpu.gyro?.y || 0).toFixed(2)} | Z {Number(mpu.gyro?.z || 0).toFixed(2)}
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-xs text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  MPU6050 sensor data unavailable ({mpu.error || 'Connect physical hardware or simulate IMU in Demo Mode'}).
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Flex Calibration & Sensor-to-Finger Mapping */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>Flex Sensor Calibration & Channel Mapping</span>
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCalibrateRelaxed}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
              >
                Calibrate Relaxed (0%)
              </button>
              <button
                type="button"
                onClick={handleCalibrateFlexed}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
              >
                Calibrate Flexed (100%)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300 font-semibold">
              <span>Flex Activation Threshold</span>
              <span className="font-mono text-cyan-400">{Math.round(flexThreshold * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Flex activation threshold"
              min={0.2}
              max={0.9}
              step={0.05}
              value={flexThreshold}
              onChange={(e) => handleThresholdChange(Number(e.target.value))}
              className="w-full h-2 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-purple-400"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {FINGER_MAPPING.map((m, idx) => (
              <div key={m.dot} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-bold text-cyan-300">Dot {m.dot} ({m.label})</span>
                  <span className="font-mono text-slate-400">
                    {Math.round((deviceState.flexSensors[idx] || 0) * 100)}%
                  </span>
                </div>
                <select
                  aria-label={`Sensor channel for Dot ${m.dot}`}
                  value={sensorMapping[idx]}
                  onChange={(e) => handleMappingChange(idx, e.target.value)}
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                >
                  <option value={-1}>Not Equipped</option>
                  {[0, 1, 2, 3, 4, 5].map((ch) => (
                    <option key={ch} value={ch}>
                      ADC Channel {ch}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeviceSettingsScreen;
