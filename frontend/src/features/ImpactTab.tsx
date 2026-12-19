import React from 'react';
import { HelpCircle, IndianRupee, TrendingUp } from 'lucide-react';
import {
  computeImpactProjection,
  JUDGE_QA_LIMITATIONS,
  PROTOTYPE_BOM,
  PROTOTYPE_BOM_TOTAL_INR,
  REVENUE_HYPOTHESES,
  VOLUME_TARGET_RANGE_INR,
} from '../engine';
import { DATA_SOURCES } from '../data/sources';
import { useVexoraStore } from '../store/useVexoraStore';

export const ImpactTab: React.FC = () => {
  const { impactAssumptions, updateImpactAssumptions } = useVexoraStore();
  const projection = computeImpactProjection(impactAssumptions);

  return (
    <div className="space-y-4 text-xs">
      {/* Editable Assumptions -> Computed Minutes Saved */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[#FFB400]">
            <TrendingUp className="w-4 h-4" />
            Golden Hour Impact Model (Modelled)
          </span>
          <span className="font-mono-telemetry text-xs font-bold text-[#1FD187]">
            {projection.minutesSavedPerCrash} min saved / crash
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono-telemetry">
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">COVERED CRASHES / YR</div>
            <div className="text-base font-bold text-[#F4F1EA]">
              {projection.coveredCrashesPerYear}
            </div>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">RESPONSE HOURS SAVED</div>
            <div className="text-base font-bold text-[#1FD187]">
              {projection.totalHoursSavedPerYear} hrs
            </div>
          </div>
        </div>

        {(
          [
            ['annualTwoWheelerCrashesCity', 'City 2W crashes/year (placeholder)', 200, 5000, 100],
            ['baselineGoldenHourMin', 'Manual 108 baseline (min)', 20, 90, 1],
            ['vexoraResponseMin', 'VexoraPulse response (min)', 8, 45, 1],
            ['fleetAdoptionPercent', 'Fleet / rider adoption (%)', 1, 100, 1],
          ] as const
        ).map(([key, label, min, max, step]) => (
          <label key={key} className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-white/80">{label}</span>
              <span className="font-mono-telemetry text-[#FFB400]">{impactAssumptions[key]}</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={impactAssumptions[key]}
              onChange={(e) => updateImpactAssumptions({ [key]: Number(e.target.value) })}
              className="w-full accent-[#FFB400]"
            />
          </label>
        ))}
        <div className="text-[10px] font-mono-telemetry text-white/50">
          {DATA_SOURCES.city_crashes.citation}
        </div>
      </div>

      {/* Prototype BOM Breakdown */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-xs text-[#F4F1EA]">
            <IndianRupee className="w-3.5 h-3.5 text-[#FFB400]" />
            Hardware BOM Breakdown
          </span>
          <span className="font-mono-telemetry text-[11px] font-bold text-[#FFB400]">
            Proto: Rs {PROTOTYPE_BOM_TOTAL_INR.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-white/15 text-white/55 font-mono-telemetry text-[10px]">
                <th className="py-1.5 pr-2">Component</th>
                <th className="py-1.5 pr-2 text-right">Proto (Rs)</th>
                <th className="py-1.5 text-right">Volume Target</th>
              </tr>
            </thead>
            <tbody>
              {PROTOTYPE_BOM.map((item) => (
                <tr key={item.component} className="border-b border-white/10 last:border-0">
                  <td className="py-1.5 pr-2">
                    <div className="font-semibold text-white/90">{item.component}</div>
                    <div className="text-[10px] text-white/55">{item.spec}</div>
                  </td>
                  <td className="py-1.5 pr-2 text-right font-mono-telemetry text-white/90">
                    {item.prototypeCostInr}
                  </td>
                  <td className="py-1.5 text-right font-mono-telemetry text-[#1FD187]">
                    {item.volumeTargetInr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pt-1 flex justify-between font-mono-telemetry text-[11px] border-t border-white/15">
          <span>Prototype Total: Rs {PROTOTYPE_BOM_TOTAL_INR.toLocaleString('en-IN')}</span>
          <span className="text-[#1FD187]">Volume target: {VOLUME_TARGET_RANGE_INR}</span>
        </div>
      </div>

      {/* Revenue Model Cards */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
          Revenue Model (Pilot Hypotheses)
        </div>
        <div className="grid grid-cols-1 gap-2">
          {REVENUE_HYPOTHESES.map((rev) => (
            <div
              key={rev.stream}
              className="rounded-lg border border-white/15 bg-white/[0.03] p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-white/95">{rev.stream}</span>
                <span className="font-mono-telemetry text-[10px] px-1.5 py-0.5 rounded bg-[#FFB400]/15 text-[#FFB400]">
                  {rev.pilotStatus}
                </span>
              </div>
              <div className="text-[11px] font-mono-telemetry text-[#1FD187]">{rev.unitModel}</div>
              <div className="text-[11px] text-white/65">{rev.rationale}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Limitations & Honest Assumptions Footer Panel */}
      <footer className="rounded-lg border border-white/20 bg-black/50 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 font-display font-bold text-xs text-[#FFB400]">
          <HelpCircle className="w-4 h-4" />
          Limitations &amp; Honest Assumptions (Judge Q&amp;A)
        </div>
        <div className="space-y-2">
          {JUDGE_QA_LIMITATIONS.map((qa) => (
            <div key={qa.question} className="space-y-0.5 border-b border-white/10 pb-2 last:border-0 last:pb-0">
              <div className="font-semibold text-white/90">{qa.question}</div>
              <div className="text-[11px] text-white/65 leading-relaxed">{qa.answer}</div>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
};
