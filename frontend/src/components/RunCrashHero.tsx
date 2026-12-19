import React, { useEffect, useState } from 'react';
import { Activity, Play, RotateCcw } from 'lucide-react';

const STORYBOARD_STEPS = [
  { id: 1, t: 'SIM 00:00', label: 'ECG / IMU Nominal', detail: '200 Hz · 0 B to flash' },
  { id: 2, t: 'SIM 01:00', label: '11.4G Impact Spike', detail: 'Path B + <5°/s immobility' },
  { id: 3, t: 'SIM 02:00', label: 'Packet Flies (4G/SMS)', detail: '≤160c GSM + 45J supercap' },
  { id: 4, t: 'SIM 07:00', label: 'Route Draws to L1 ER', detail: 'ICU + CT + Blood Bank' },
  {
    id: 5,
    t: 'SIM 14:00',
    label: 'Alert sent · ER matched',
    detail: 'SIM 14 min vs 52 min manual (modelled)',
  },
];

export const RunCrashHero: React.FC = () => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= 15) {
          setRunning(false);
          return 15;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const stage =
    elapsedSec === 0
      ? 0
      : elapsedSec < 3
        ? 1
        : elapsedSec < 6
          ? 2
          : elapsedSec < 9
            ? 3
            : elapsedSec < 13
              ? 4
              : 5;

  // Same simulated clock scale: 15 real sec -> ~14 simulated min at demo speed
  const simMin = Math.min(14, Math.round((elapsedSec / 15) * 14));

  if (reducedMotion) {
    return (
      <div className="rounded-xl border-2 border-[#0B0D10] bg-[#0B0D10] text-[#F4F1EA] p-6 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <span className="font-mono-telemetry text-xs text-[#FFB400] uppercase tracking-wider font-bold">
            Crash-to-ER Storyboard
          </span>
          <span className="font-mono-telemetry text-[10px] text-white/70">Reduced Motion</span>
        </div>
        <div className="space-y-2">
          {STORYBOARD_STEPS.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded bg-white/5 border border-white/10 text-xs"
            >
              <span className="font-mono-telemetry text-[#FFB400] font-bold">{s.t}</span>
              <span className="font-semibold flex-1">{s.label}</span>
              <span className="font-mono-telemetry text-[10px] text-white/75">{s.detail}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border-2 bg-[#0B0D10] text-[#F4F1EA] p-6 shadow-2xl space-y-4 transition-colors ${
        stage === 2
          ? 'border-[#FF3B30] shadow-[0_0_0_4px_rgba(255,59,48,0.35)]'
          : 'border-[#0B0D10]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-3">
        <span className="inline-flex items-center gap-2 font-mono-telemetry text-xs text-[#FFB400] uppercase tracking-wider font-bold">
          <Activity className="w-4 h-4 text-[#FF3B30]" />
          Flight Recorder · 15s Crash-to-ER
        </span>
        <span className="font-mono-telemetry text-xs font-bold px-2 py-0.5 rounded bg-white/10 text-[#F4F1EA]">
          {elapsedSec === 0 ? 'READY' : `SIM ${simMin}m (${elapsedSec}s/15s)`}
        </span>
      </div>

      {/* Enlarged Cinematic SVG Stage */}
      <div className="rounded-lg bg-[#12161C] border border-white/10 p-4 space-y-3">
        <svg viewBox="0 0 360 92" className="w-full h-24" aria-label="Telemetry sequence visual">
          <line x1="0" y1="52" x2="360" y2="52" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />

          {/* ECG + Impact Spike */}
          <path
            d={
              stage >= 2
                ? 'M4 52 H60 L70 32 L80 70 L90 52 H125 L134 8 L144 84 L154 52 H214'
                : 'M4 52 H60 L70 36 L80 68 L90 52 H155 L165 36 L175 68 L185 52 H214'
            }
            fill="none"
            stroke={stage >= 2 ? '#FF3B30' : '#1FD187'}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Packet flying (stage >= 3) */}
          {stage >= 3 && (
            <g>
              <line x1="220" y1="26" x2="296" y2="26" stroke="#FFB400" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx={stage === 3 ? 258 : 296} cy="26" r="4.5" fill="#FFB400" />
              <text x="220" y="16" fill="#FFB400" fontSize="10" fontFamily="JetBrains Mono, monospace">
                VP1|11.4G|SMS
              </text>
            </g>
          )}

          {/* Route drawing to ER (stage >= 4) */}
          {stage >= 4 && (
            <g>
              <path
                d="M220 70 Q268 48 338 68"
                fill="none"
                stroke="#1FD187"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="338" cy="68" r="5.5" fill={stage === 5 ? '#1FD187' : '#FFB400'} />
              <text x="314" y="54" fill="#1FD187" fontSize="10" fontFamily="JetBrains Mono, monospace">
                L1 ER
              </text>
            </g>
          )}
        </svg>

        <div className="text-xs font-mono-telemetry">
          <span className="text-[#FFB400] font-semibold">
            {stage === 0 && 'Ready — press Run Crash to simulate full chain'}
            {stage === 1 && '01 · 200 Hz IMU nominal (0 B written to flash)'}
            {stage === 2 && '02 · 11.4G Impact + Immobility (<5°/s)'}
            {stage === 3 && '03 · Packet flies (4G -> ≤160c SMS fallback)'}
            {stage === 4 && '04 · Route draws to matched Level-1 Trauma ER'}
            {stage === 5 && 'Alert sent · ER matched · SIM 14 min vs 52 min manual (modelled)'}
          </span>
        </div>

        {/* Result Frame at end */}
        {stage === 5 && (
          <div className="pt-2.5 border-t border-white/15 space-y-2 text-[11px] font-mono-telemetry">
            <div className="rounded bg-[#1FD187]/15 border border-[#1FD187]/40 px-2.5 py-1.5 text-[#1FD187] font-bold">
              Alert sent · ER matched · SIM 14 min vs 52 min manual (modelled)
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[#1FD187]">
                <span>VexoraPulse (simulated)</span>
                <span>14 min</span>
              </div>
              <div className="w-full h-2 rounded bg-black/60 overflow-hidden">
                <div className="h-full bg-[#1FD187]" style={{ width: '27%' }} />
              </div>
              <div className="flex items-center justify-between text-white/70">
                <span>Manual 108 baseline (modelled)</span>
                <span>52 min</span>
              </div>
              <div className="w-full h-2 rounded bg-black/60 overflow-hidden">
                <div className="h-full bg-white/40" style={{ width: '100%' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setElapsedSec(1);
            setRunning(true);
          }}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-base hover:bg-[#ffc333] transition-colors cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          {running ? 'Crash Sequence Running...' : elapsedSec >= 15 ? 'Replay Crash' : 'Run Crash'}
        </button>
        {elapsedSec > 0 && (
          <button
            type="button"
            aria-label="Reset hero crash sequence"
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
            }}
            className="px-3.5 rounded-md border border-white/20 bg-white/5 hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
