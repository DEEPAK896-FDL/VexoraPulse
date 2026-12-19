import React from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import {
  buildCorridorCsv,
  CITIES,
  computeVehicleProtectionScore,
  CORRIDOR_CSV_FILENAME,
} from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

export const AnalyticsTab: React.FC = () => {
  const { cityId } = useVexoraStore();
  const city = CITIES[cityId];

  const protection = computeVehicleProtectionScore(city.corridors, true, true);
  const sortedCorridors = [...city.corridors].sort((a, b) => b.riskScore - a.riskScore);

  const handleExportCsv = () => {
    const csv = buildCorridorCsv(sortedCorridors);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', CORRIDOR_CSV_FILENAME);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Vehicle Protection Score */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-sm text-[#1FD187]">
            <ShieldCheck className="w-4 h-4" />
            Anonymized Vehicle Protection Score
          </div>
          <span className="font-mono-telemetry text-lg font-bold text-[#F4F1EA]">
            {protection.score}/100 ({protection.grade})
          </span>
        </div>

        <div className="space-y-1">
          {protection.factors.map((f) => (
            <div
              key={f.label}
              className="flex items-center justify-between py-1 border-b border-white/10 last:border-0 text-[11px]"
            >
              <span className="text-white/70">{f.label}</span>
              <span className="font-mono-telemetry text-white/90">{f.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Corridor Black-Spot Ranked List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
            {city.name} Corridor Black-Spots (Simulated)
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#FFB400] text-[#0B0D10] font-bold text-[11px] hover:bg-[#ffc333] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Anonymized Dataset
          </button>
        </div>

        <div className="space-y-2">
          {sortedCorridors.map((c, idx) => (
            <div
              key={c.id}
              className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white/95">
                  #{idx + 1} · {c.corridorName}
                </span>
                <span
                  className={`font-mono-telemetry text-[11px] font-bold px-2 py-0.5 rounded ${
                    c.riskScore >= 85
                      ? 'bg-[#FF3B30]/20 text-[#FF3B30]'
                      : 'bg-[#FFB400]/20 text-[#FFB400]'
                  }`}
                >
                  Risk {c.riskScore}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${c.riskScore}%`,
                    backgroundColor: c.riskScore >= 85 ? '#FF3B30' : '#FFB400',
                  }}
                />
              </div>

              <div className="flex flex-wrap justify-between gap-2 font-mono-telemetry text-[10px] text-white/65">
                <span>{c.incidentsLast90d} incidents (90d sim)</span>
                <span>Avg {c.avgImpactG}G</span>
                <span>Median {c.medianResponseMin}m</span>
              </div>
              <div className="text-[11px] text-white/60">Hazard: {c.primaryHazard}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
