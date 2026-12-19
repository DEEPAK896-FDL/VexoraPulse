import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HardDrive, Lock, ShieldCheck } from 'lucide-react';
import { useVexoraStore } from '../store/useVexoraStore';

export const BlackBoxTab: React.FC = () => {
  const { blackBox, setBlackBoxScrubber } = useVexoraStore();
  const activeSample = blackBox.samples[blackBox.scrubberIndex] ?? blackBox.samples[0];

  return (
    <div className="space-y-4 text-xs">
      {/* Status Banner */}
      <div
        className={`rounded-lg border p-3 space-y-1.5 ${
          blackBox.frozen
            ? 'border-[#FF3B30]/60 bg-[#FF3B30]/10'
            : 'border-[#1FD187]/40 bg-[#1FD187]/10'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-sm">
            <HardDrive
              className={`w-4 h-4 ${blackBox.frozen ? 'text-[#FF3B30]' : 'text-[#1FD187]'}`}
            />
            {blackBox.frozen
              ? '15s RAM Buffer Frozen & Dumped to Flash'
              : '15s Volatile RAM Ring-Buffer (Overwriting)'}
          </div>
          <span className="font-mono-telemetry text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/15">
            {blackBox.frozen ? 'QUEUED FOR TX' : 'LIVE RING'}
          </span>
        </div>
        <p className="text-[11px] text-white/80">
          {blackBox.frozen
            ? `Crash trigger froze the 15-second pre-crash ring-buffer, dumped ${(
                blackBox.flashDumpBytes / 1000
              ).toFixed(1)} KB to flash, and queued it for transmission.`
            : 'Continuously overwriting in volatile RAM every 15 seconds. Zero bytes written to flash during normal riding.'}
        </p>
      </div>

      {/* Privacy Proof Panel */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center gap-2 font-display font-bold text-xs text-[#1FD187]">
          <ShieldCheck className="w-4 h-4" />
          Privacy Proof (Zero Routine Tracking)
        </div>
        <div className="grid grid-cols-3 gap-2 font-mono-telemetry">
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">RAM BUFFER</div>
            <div className="text-sm font-bold text-[#F4F1EA]">
              {blackBox.bufferWindowSec}s
            </div>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">TRIPS LOGGED</div>
            <div className="text-sm font-bold text-[#1FD187]">{blackBox.tripsLogged}</div>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">NORMAL FLASH</div>
            <div className="text-sm font-bold text-[#1FD187]">
              {blackBox.flashBytesWrittenNormal} B
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-white/65">
          <Lock className="w-3.5 h-3.5 text-[#1FD187] shrink-0" />
          Zero bytes written to flash during normal riding.
        </div>
      </div>

      {/* Pre-Crash Braking Curve + Impact Vector */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
            Pre-Crash Braking &amp; Speed Curve (-15s to 0s)
          </span>
          <span className="font-mono-telemetry text-[10px] text-[#FFB400]">
            t = {activeSample.offsetSec}s
          </span>
        </div>

        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={blackBox.samples} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="offsetSec"
                tick={{ fill: '#9CA3AF', fontSize: 10 }}
                tickFormatter={(v) => `${v}s`}
              />
              <YAxis tick={{ fill: '#9CA3AF', fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B0D10',
                  borderColor: 'rgba(255,255,255,0.2)',
                  fontSize: '11px',
                }}
              />
              <Area
                type="monotone"
                dataKey="speedKmh"
                name="Speed (km/h)"
                stroke="#FFB400"
                fill="#FFB400"
                fillOpacity={0.18}
              />
              <Area
                type="monotone"
                dataKey="impactG"
                name="Impact (G)"
                stroke="#FF3B30"
                fill="#FF3B30"
                fillOpacity={0.22}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Scrubber */}
        <label className="block space-y-1 pt-1">
          <div className="flex justify-between text-[11px] font-mono-telemetry">
            <span className="text-white/70">Replay Scrubber</span>
            <span className="text-[#FFB400]">
              {activeSample.offsetSec}s · {activeSample.speedKmh} km/h · {activeSample.impactG}G ·
              Vector {activeSample.vectorAngleDeg}°
            </span>
          </div>
          <input
            type="range"
            aria-label="Black-Box Replay Scrubber"
            min={0}
            max={blackBox.samples.length - 1}
            value={blackBox.scrubberIndex}
            onChange={(e) => setBlackBoxScrubber(Number(e.target.value))}
            className="w-full accent-[#FFB400]"
          />
        </label>
      </div>
    </div>
  );
};
