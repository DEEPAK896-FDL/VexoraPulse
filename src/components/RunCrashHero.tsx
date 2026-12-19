import React, { useEffect, useState } from 'react';
import { Activity, Play, RotateCcw } from 'lucide-react';

const STORYBOARD_STEPS = [
  { id: 1, t: '00s', label: 'ECG / IMU Nominal', detail: '200 Hz · 0 B to flash' },
  { id: 2, t: '03s', label: '11.4G Impact Spike', detail: 'Path B + <5°/s immobility' },
  { id: 3, t: '06s', label: 'Packet Flies (4G/SMS)', detail: '≤160c GSM + 45J supercap' },
  { id: 4, t: '10s', label: 'Route Draws to L1 ER', detail: 'ICU + CT + Blood Bank' },
  { id: 5, t: '15s', label: 'ER Arrives', detail: '18m vs 52m manual 108 (modelled)' },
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

  if (reducedMotion) {
    return (
      <div className="rounded-lg border-2 border-[#0B0D10] bg-[#0B0D10] text-[#F4F1EA] p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
          <span className="font-mono-telemetry text-xs text-[#FFB400] uppercase tracking-wider">
            Crash-to-ER Storyboard
          </span>
          <span className="font-mono-telemetry text-[10px] text-white/70">Reduced Motion</span>
        </div>
        <div className="space-y-2">
          {STORYBOARD_STEPS.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 p-2 rounded bg-white/5 border border-white/10 text-xs"
            >
              <span className="font-mono-telemetry text-[#FFB400] font-bold">{s.t}</span>
              <span className="font-semibold flex-1">{s.label}</span>
              <span className="font-mono-telemetry text-[10px] text-white/70">{s.detail}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border-2 bg-[#0B0D10] text-[#F4F1EA] p-5 shadow-xl space-y-4 transition-colors ${
        stage === 2
          ? 'border-[#FF3B30] shadow-[0_0_0_3px_rgba(255,59,48,0.35)]'
          : 'border-[#0B0D10]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono-telemetry text-xs text-[#FFB400] uppercase tracking-wider">
          <Activity className="w-3.5 h-3.5 text-[#FF3B30]" />
          15s Crash-to-ER Flight Recorder
        </span>
        <span className="font-mono-telemetry text-xs font-bold text-white/85">
          {elapsedSec.toString().padStart(2, '0')}s / 15s
        </span>
      </div>

      {/* Cinematic SVG Stage */}
      <div className="rounded-md bg-[#12161C] border border-white/10 p-3 space-y-2.5">
        <svg viewBox="0 0 320 74" className="w-full h-18" aria-label="Telemetry sequence visual">
          {/* Baseline grid */}
          <line x1="0" y1="42" x2="320" y2="42" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />

          {/* ECG + Impact Spike */}
          <path
            d={
              stage >= 2
                ? 'M4 42 H55 L64 26 L72 56 L80 42 H112 L120 6 L128 66 L136 42 H190'
                : 'M4 42 H55 L64 28 L72 54 L80 42 H140 L149 28 L157 54 L165 42 H190'
            }
            fill="none"
            stroke={stage >= 2 ? '#FF3B30' : '#1FD187'}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Packet flying (stage >= 3) */}
          {stage >= 3 && (
            <g>
              <line x1="194" y1="22" x2="258" y2="22" stroke="#FFB400" strokeWidth="1.8" strokeDasharray="4 3" />
              <circle cx={stage === 3 ? 226 : 258} cy="22" r="4" fill="#FFB400" />
              <text x="196" y="14" fill="#FFB400" fontSize="9" fontFamily="JetBrains Mono, monospace">
                VP1|11.4G|SMS
              </text>
            </g>
          )}

          {/* Route drawing to ER (stage >= 4) */}
          {stage >= 4 && (
            <g>
              <path
                d="M194 56 Q230 38 298 54"
                fill="none"
                stroke="#1FD187"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="298" cy="54" r="5" fill={stage === 5 ? '#1FD187' : '#FFB400'} />
              <text x="278" y="44" fill="#1FD187" fontSize="9" fontFamily="JetBrains Mono, monospace">
                L1 ER
              </text>
            </g>
          )}
        </svg>

        <div className="flex items-center justify-between text-xs font-mono-telemetry">
          <span className="text-[#FFB400] font-semibold">
            {stage === 0 && 'Ready — press Run Crash'}
            {stage === 1 && '01 · 200 Hz IMU nominal'}
            {stage === 2 && '02 · 11.4G Impact + Immobility'}
            {stage === 3 && '03 · Packet flies (4G -> ≤160c SMS)'}
            {stage === 4 && '04 · Route draws to matched L1 ER'}
            {stage === 5 && '05 · ER arrives · 18m vs 52m manual 108 (modelled)'}
          </span>
        </div>

        {/* Comparison bar at end */}
        {stage === 5 && (
          <div className="pt-2 border-t border-white/10 space-y-1.5 text-[10px] font-mono-telemetry">
            <div className="flex items-center justify-between">
              <span className="text-[#1FD187] font-bold">VexoraPulse (modelled)</span>
              <span className="text-[#1FD187]">18 min</span>
            </div>
            <div className="w-full h-2 rounded bg-black/60 overflow-hidden">
              <div className="h-full bg-[#1FD187]" style={{ width: '35%' }} />
            </div>
            <div className="flex items-center justify-between text-white/70">
              <span>Manual 108 baseline (modelled)</span>
              <span>52 min</span>
            </div>
            <div className="w-full h-2 rounded bg-black/60 overflow-hidden">
              <div className="h-full bg-white/40" style={{ width: '100%' }} />
            </div>
          </div>
        )}
      </div>

      {/* One Big CTA Button */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setElapsedSec(1);
            setRunning(true);
          }}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] transition-colors cursor-pointer"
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
            className="px-3 rounded-md border border-white/20 bg-white/5 hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
