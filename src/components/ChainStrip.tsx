import React from 'react';
import { computeModelledManualBaselineMin } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

const STAGES = [
  { id: 'impact', label: 'Impact' },
  { id: 'detect', label: 'Detect' },
  { id: 'alert', label: 'Alert' },
  { id: 'triage', label: 'Triage' },
  { id: 'dispatch', label: 'Dispatch' },
  { id: 'on_scene', label: 'On scene' },
  { id: 'er', label: 'ER' },
] as const;

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const ChainStrip: React.FC = () => {
  const {
    crashTriggered,
    buzzerActive,
    cascadeDeliveredVia,
    selectedHospitalId,
    dispatchStatus,
    goldenHourElapsedSec,
    baselineAssumptions,
  } = useVexoraStore();

  const manualBaselineMin = computeModelledManualBaselineMin(baselineAssumptions);

  // Determine highest completed stage index (0..6, or -1 if idle)
  let completedIdx = -1;
  if (buzzerActive || crashTriggered) completedIdx = 1;
  if (crashTriggered && cascadeDeliveredVia) completedIdx = 2;
  if (crashTriggered && selectedHospitalId) completedIdx = 3;
  if (dispatchStatus === 'dispatched' || dispatchStatus === 'en_route') completedIdx = 4;
  if (dispatchStatus === 'on_scene' || dispatchStatus === 'to_hospital') completedIdx = 5;
  if (dispatchStatus === 'arrived') completedIdx = 6;

  const progressPct = completedIdx < 0 ? 0 : Math.round(((completedIdx + 1) / STAGES.length) * 100);

  return (
    <div
      aria-label="7-Stage Emergency Chain Progress"
      className="bg-[#12161C] border-b border-white/15 px-3 sm:px-4 py-1.5 text-[#F4F1EA] shrink-0"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          {STAGES.map((stage, idx) => {
            const done = idx <= completedIdx;
            const current = idx === completedIdx + 1 && completedIdx >= 0;
            return (
              <div key={stage.id} className="flex items-center gap-1.5 shrink-0">
                <div
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono-telemetry text-[10px] border ${
                    done
                      ? 'bg-[#1FD187]/15 border-[#1FD187]/60 text-[#1FD187] font-bold'
                      : current
                        ? 'bg-[#FFB400]/15 border-[#FFB400] text-[#FFB400] font-bold'
                        : 'bg-white/[0.03] border-white/10 text-white/55'
                  }`}
                >
                  <span>{idx + 1}.</span>
                  <span>{stage.label}</span>
                  {done && (
                    <span className="text-[9px] opacity-85">
                      {idx === 0 ? '00:00' : fmtSec(Math.min(goldenHourElapsedSec, idx * 3))}
                    </span>
                  )}
                </div>
                {idx < STAGES.length - 1 && (
                  <span className="text-white/25 text-[10px]" aria-hidden="true">
                    →
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Ghost bar comparing against modelled manual 108 baseline */}
        <div className="hidden lg:flex items-center gap-2 shrink-0 font-mono-telemetry text-[10px]">
          <span className="text-white/60">
            {completedIdx < 0
              ? `READY · ${manualBaselineMin}m manual 108 ghost (modelled)`
              : `${fmtSec(goldenHourElapsedSec)} vs ${manualBaselineMin}m manual (modelled)`}
          </span>
          <div className="relative w-24 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-white/20"
              style={{ width: '100%' }}
              title={`Modelled manual 108 baseline: ${manualBaselineMin}m`}
            />
            <div
              className="relative h-full bg-[#1FD187] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
