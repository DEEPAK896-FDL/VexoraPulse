import React, { useEffect, useRef, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  BellRing,
  CheckCircle2,
  ShieldAlert,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { CRASH_PRESETS, generateImuWaveform } from '../engine';
import type { CrashPresetId } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

export const DecisionLabTab: React.FC = () => {
  const {
    telemetry,
    activePreset,
    classification,
    buzzerActive,
    buzzerCountdownSec,
    buzzerCancelled,
    updateTelemetry,
    applyPreset,
    cancelBuzzer,
    confirmCrashAlert,
  } = useVexoraStore();

  const [buzzerAudioEnabled, setBuzzerAudioEnabled] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Optional simulated 85 dB buzzer via WebAudio (muted by default)
  useEffect(() => {
    if (!buzzerActive || !buzzerAudioEnabled) return;
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = audioCtxRef.current ?? new AudioCtx();
    audioCtxRef.current = ctx;

    const playBeep = () => {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2400;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    };

    playBeep();
    const interval = window.setInterval(playBeep, 1000);
    return () => window.clearInterval(interval);
  }, [buzzerActive, buzzerAudioEnabled]);

  const imuData = generateImuWaveform(telemetry);

  // Live logic-gate states
  const pathAImpact = telemetry.impactG >= 4 && telemetry.impactG <= 7;
  const pathBImpact = telemetry.impactG > 7;
  const tiltPass = telemetry.tiltDeg > 60;
  const gyroPass = telemetry.gyroDegPerSec < 5;
  const timerPass = telemetry.sustainSeconds >= 10;
  const pathAOut = pathAImpact && tiltPass && gyroPass && timerPass;
  const pathBOut = pathBImpact && gyroPass;

  const gateClass = (active: boolean, alert = false) =>
    active
      ? alert
        ? 'border-[#FF3B30] bg-[#FF3B30]/20 text-[#F4F1EA]'
        : 'border-[#1FD187] bg-[#1FD187]/15 text-[#1FD187]'
      : 'border-white/15 bg-black/40 text-white/55';

  return (
    <div className="space-y-4 text-xs">
      {/* 1. 200Hz IMU Waveform at TOP */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/70">
            200Hz IMU Waveform (200ms)
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono-telemetry text-[10px] text-[#FFB400] font-bold">
              Peak {telemetry.impactG.toFixed(1)}G
            </span>
            <button
              type="button"
              onClick={() => setBuzzerAudioEnabled((v) => !v)}
              aria-label={buzzerAudioEnabled ? 'Mute 85dB buzzer' : 'Enable simulated 85dB buzzer'}
              title={buzzerAudioEnabled ? 'Buzzer audio ON (muted by default)' : 'Buzzer audio muted'}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono-telemetry cursor-pointer ${
                buzzerAudioEnabled
                  ? 'border-[#FFB400] bg-[#FFB400]/20 text-[#FFB400]'
                  : 'border-white/15 bg-white/5 text-white/60 hover:text-white'
              }`}
            >
              {buzzerAudioEnabled ? (
                <Volume2 className="w-3 h-3" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              85dB {buzzerAudioEnabled ? 'ON' : 'MUTED'}
            </button>
          </div>
        </div>
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={imuData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="tMs"
                tick={{ fill: '#9CA3AF', fontSize: 10 }}
                tickFormatter={(v) => `${v}ms`}
              />
              <YAxis tick={{ fill: '#9CA3AF', fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B0D10',
                  borderColor: 'rgba(255,255,255,0.2)',
                  fontSize: '11px',
                }}
              />
              <Line
                type="monotone"
                dataKey="accelG"
                name="Accel (G)"
                stroke="#FF3B30"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="gyroDegPerSec"
                name="Gyro (°/s)"
                stroke="#FFB400"
                strokeWidth={1.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Logic-Gate Circuit Diagram (Path A & Path B) */}
      <div
        aria-label="Crash Classifier Logic Gate Circuit"
        className="rounded-lg border border-white/15 bg-[#0B0D10] p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-[#FFB400]">
            Dual-Path Logic Circuit
          </span>
          <span className="font-mono-telemetry text-[10px] text-white/60">
            Live threshold gates
          </span>
        </div>

        {/* Path A Row */}
        <div className="space-y-1">
          <div className="text-[10px] font-mono-telemetry text-white/60">
            PATH A (4–7G + &gt;60° + &lt;5°/s + 10s → 15s buzzer)
          </div>
          <div className="grid grid-cols-5 gap-1 items-center font-mono-telemetry text-[10px]">
            <div className={`p-1.5 rounded border text-center ${gateClass(pathAImpact)}`}>
              <div className="font-bold">4–7G</div>
              <div>{telemetry.impactG.toFixed(1)}G</div>
            </div>
            <div className={`p-1.5 rounded border text-center ${gateClass(tiltPass)}`}>
              <div className="font-bold">&gt;60°</div>
              <div>{telemetry.tiltDeg}°</div>
            </div>
            <div className={`p-1.5 rounded border text-center ${gateClass(gyroPass)}`}>
              <div className="font-bold">&lt;5°/s</div>
              <div>{telemetry.gyroDegPerSec}</div>
            </div>
            <div className={`p-1.5 rounded border text-center ${gateClass(timerPass)}`}>
              <div className="font-bold">≥10s</div>
              <div>{telemetry.sustainSeconds}s</div>
            </div>
            <div
              className={`p-1.5 rounded border text-center font-bold ${
                pathAOut
                  ? 'border-[#FFB400] bg-[#FFB400] text-[#0B0D10]'
                  : 'border-white/15 bg-black/40 text-white/45'
              }`}
            >
              AND A
            </div>
          </div>
        </div>

        {/* Path B Row */}
        <div className="space-y-1">
          <div className="text-[10px] font-mono-telemetry text-white/60">
            PATH B (&gt;7G + &lt;5°/s → immediate, tilt exempt)
          </div>
          <div className="grid grid-cols-4 gap-1 items-center font-mono-telemetry text-[10px]">
            <div className={`p-1.5 rounded border text-center ${gateClass(pathBImpact, true)}`}>
              <div className="font-bold">&gt;7G</div>
              <div>{telemetry.impactG.toFixed(1)}G</div>
            </div>
            <div className={`p-1.5 rounded border text-center ${gateClass(gyroPass, true)}`}>
              <div className="font-bold">&lt;5°/s</div>
              <div>{telemetry.gyroDegPerSec}</div>
            </div>
            <div className="p-1.5 rounded border border-white/10 bg-white/[0.02] text-center text-white/50">
              <div>TILT</div>
              <div>EXEMPT</div>
            </div>
            <div
              className={`p-1.5 rounded border text-center font-bold ${
                pathBOut
                  ? 'border-[#FF3B30] bg-[#FF3B30] text-white'
                  : 'border-white/15 bg-black/40 text-white/45'
              }`}
            >
              AND B
            </div>
          </div>
        </div>
      </div>

      {/* Presets */}
      <div>
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60 mb-2">
          Scenario Presets
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(CRASH_PRESETS) as CrashPresetId[]).map((id) => {
            const p = CRASH_PRESETS[id];
            const isSelected = activePreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => applyPreset(id)}
                className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFB400] text-[#0B0D10] border-[#FFB400] font-bold'
                    : 'bg-white/5 text-[#F4F1EA] border-white/15 hover:border-[#FFB400]/60'
                }`}
              >
                <div className="text-xs font-semibold">{p.label}</div>
                <div
                  className={`text-[10px] mt-0.5 line-clamp-1 ${
                    isSelected ? 'text-[#0B0D10]/75' : 'text-white/55'
                  }`}
                >
                  {p.input.impactG}G · {p.input.tiltDeg}° · {p.input.gyroDegPerSec}°/s
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Path A 15s 85dB Buzzer Countdown Banner */}
      {buzzerActive && (
        <div className="rounded-lg border-2 border-[#FFB400] bg-[#FFB400]/15 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#FFB400] font-display font-bold text-sm">
              <BellRing className="w-4 h-4 animate-bounce" />
              85dB Handlebar Buzzer Active
            </div>
            <span className="font-mono-telemetry text-lg font-bold text-[#FFB400]">
              {buzzerCountdownSec}s
            </span>
          </div>
          <p className="text-[11px] text-white/80">
            Path A sustained lean + immobility detected. Alert dispatches automatically when
            countdown reaches 0s unless cancelled by rider.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelBuzzer}
              className="flex-1 py-2 px-3 rounded-md bg-[#1FD187] text-[#0B0D10] font-display font-bold text-xs hover:bg-[#32e098] transition-colors cursor-pointer"
            >
              Handlebar: &ldquo;I&apos;m OK&rdquo; (Cancel)
            </button>
            <button
              type="button"
              onClick={confirmCrashAlert}
              className="py-2 px-3 rounded-md bg-[#FF3B30] text-white font-semibold text-xs hover:bg-[#e5352b] transition-colors cursor-pointer"
            >
              Send Now
            </button>
          </div>
        </div>
      )}

      {buzzerCancelled && (
        <div className="rounded-md border border-[#1FD187]/40 bg-[#1FD187]/10 p-2.5 text-[#1FD187] font-medium">
          Rider pressed handlebar &ldquo;I&apos;m OK&rdquo; — alert cancelled, zero emergency dispatch.
        </div>
      )}

      {/* Verdict Banner */}
      <div
        className={`rounded-lg border p-3 space-y-1.5 ${
          classification.triggered
            ? 'border-[#FF3B30]/60 bg-[#FF3B30]/10'
            : 'border-white/15 bg-white/5'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-display font-bold text-xs">
            {classification.triggered ? (
              <AlertOctagon className="w-4 h-4 text-[#FF3B30]" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[#1FD187]" />
            )}
            <span>{classification.headline}</span>
          </div>
          <span
            className={`font-mono-telemetry text-[10px] px-2 py-0.5 rounded font-bold ${
              classification.severity === 'Critical'
                ? 'bg-[#FF3B30] text-white'
                : classification.severity === 'Moderate'
                  ? 'bg-[#FFB400] text-[#0B0D10]'
                  : 'bg-[#1FD187]/20 text-[#1FD187]'
            }`}
          >
            {classification.severity}
          </span>
        </div>
        <p className="text-[11px] text-white/85 font-mono-telemetry">{classification.reason}</p>
        <p className="text-[11px] text-white/60">{classification.sensorNote}</p>
      </div>

      {/* Telemetry Sliders */}
      <div className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-3">
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
          Live Sensor Inputs
        </div>

        {(
          [
            ['speedKmh', 'Pre-impact Speed', 0, 140, 1, 'km/h'],
            ['impactG', 'Impact G-Force', 0, 16, 0.1, 'G'],
            ['tiltDeg', 'Chassis Tilt Angle', 0, 180, 1, '°'],
            ['gyroDegPerSec', 'Post-impact Gyro Rate', 0, 60, 0.5, '°/s'],
            ['gpsDriftKmh', 'GPS Speed Drift', 0, 60, 1, 'km/h'],
            ['sustainSeconds', 'Immobility Sustain', 0, 15, 1, 's'],
          ] as const
        ).map(([key, label, min, max, step, unit]) => (
          <label key={key} className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-white/80">{label}</span>
              <span className="font-mono-telemetry font-bold text-[#FFB400]">
                {telemetry[key]} {unit}
              </span>
            </div>
            <input
              type="range"
              aria-label={label}
              min={min}
              max={max}
              step={step}
              value={telemetry[key]}
              onChange={(e) => updateTelemetry({ [key]: Number(e.target.value) })}
              className="w-full accent-[#FFB400]"
            />
          </label>
        ))}
      </div>

      {/* Step-by-Step Verdict Trace */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
          Step-by-Step Verdict Trace
        </div>
        <div className="space-y-1.5">
          {classification.trace.map((step) => (
            <div
              key={step.step}
              className="flex items-start gap-2 p-2 rounded bg-black/30 border border-white/5"
            >
              {step.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1FD187] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-white/40 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white/90">
                    {step.step}. {step.label}
                  </span>
                  <span className="font-mono-telemetry text-[10px] text-white/50">
                    {step.condition}
                  </span>
                </div>
                <div className="font-mono-telemetry text-[10px] text-white/70 mt-0.5">
                  {step.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
