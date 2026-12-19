import React from 'react';
import {
  BedDouble,
  CheckCircle2,
  Droplets,
  FastForward,
  RotateCcw,
  Scan,
  XCircle,
} from 'lucide-react';
import { HEARTBEAT_TTL_SEC, formatHeartbeatTtl } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

const HeartbeatRing: React.FC<{ ageSec: number }> = ({ ageSec }) => {
  const remainingRatio = Math.max(0, Math.min(1, 1 - ageSec / HEARTBEAT_TTL_SEC));
  const r = 10;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - remainingRatio);
  const color = remainingRatio === 0 ? '#FF3B30' : remainingRatio < 0.25 ? '#FFB400' : '#1FD187';

  return (
    <svg width="26" height="26" viewBox="0 0 26 26" className="shrink-0" aria-hidden="true">
      <circle cx="13" cy="13" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
      <circle
        cx="13"
        cy="13"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeDasharray={circ}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        transform="rotate(-90 13 13)"
      />
    </svg>
  );
};

function shortChipLabel(reason: string): string {
  if (reason.includes('No CT')) return 'No CT';
  if (reason.includes('No Blood Bank')) return 'No Blood Bank';
  if (reason.includes('0 ICU')) return '0 ICU Beds';
  if (reason.includes('Divert/Full')) return 'Divert/Full';
  if (reason.includes('4h TTL')) return '>4h TTL';
  return 'Excluded';
}

export const TriageTab: React.FC = () => {
  const {
    classification,
    rankedHospitals,
    selectedHospitalId,
    toggleHospitalDivert,
    fastForward4Hours,
    resetHeartbeats,
    selectHospital,
  } = useVexoraStore();

  const winner = rankedHospitals.find((r) => r.eligible);

  return (
    <div className="space-y-4 text-xs">
      {/* Severity + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/[0.03] p-3">
        <div>
          <div className="text-[10px] font-mono-telemetry uppercase text-white/60">
            Computed Trauma Severity
          </div>
          <div className="font-display font-bold text-sm mt-0.5">
            {classification.severity} Trauma Protocol
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={fastForward4Hours}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#FFB400]/15 border border-[#FFB400]/50 text-[#FFB400] font-semibold hover:bg-[#FFB400]/25 transition-colors cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            Fast-forward 4h
          </button>
          <button
            type="button"
            onClick={resetHeartbeats}
            title="Reset hospital heartbeats"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-white/5 border border-white/15 text-white/80 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Winner 3-line "Why this hospital" card */}
      {winner ? (
        <div className="rounded-lg border-2 border-[#1FD187] bg-[#1FD187]/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono-telemetry text-[10px] uppercase tracking-wider text-[#1FD187] font-bold">
              Top Matched ER · Score {winner.score}
            </span>
            <span className="font-mono-telemetry text-[11px] font-bold text-[#F4F1EA]">
              {winner.etaMin} min ETA
            </span>
          </div>
          <div className="font-display font-bold text-sm text-[#F4F1EA]">
            {winner.hospital.name}
          </div>
          <div className="rounded bg-black/40 border border-[#1FD187]/25 p-2 space-y-0.5 text-[11px]">
            <div className="font-mono-telemetry text-[10px] uppercase text-[#1FD187] font-bold">
              Why this hospital
            </div>
            <div className="text-white/90">
              1. Capability: {winner.hospital.tier} ({winner.hospital.icuBedsAvailable} ICU, CT
              {winner.hospital.hasBloodBank ? ', Blood Bank' : ''})
            </div>
            <div className="text-white/80">
              2. Proximity: {winner.distanceKm} km from crash pin ({winner.etaMin} min ETA)
            </div>
            <div className="text-white/80">
              3. Capacity Freshness: {formatHeartbeatTtl(winner.hospital.heartbeatAgeSec)}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border-2 border-[#FF3B30] bg-[#FF3B30]/15 p-3 text-[#FF3B30] font-semibold">
          All hospitals excluded or expired (&gt;4h TTL). Refresh heartbeats or clear Divert
          overrides to restore routing.
        </div>
      )}

      {/* Ranked & Excluded List */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
          Explainable Ranking (Illustrative Hospital Data)
        </div>

        {rankedHospitals.map((item) => {
          const h = item.hospital;
          const isSelected = h.id === selectedHospitalId && item.eligible;
          return (
            <div
              key={h.id}
              className={`rounded-lg border p-3 space-y-2 transition-colors ${
                !item.eligible
                  ? 'border-white/10 bg-white/[0.02] opacity-60 grayscale-[35%]'
                  : isSelected
                    ? 'border-[#1FD187] bg-white/[0.06]'
                    : 'border-white/15 bg-white/[0.03]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  disabled={!item.eligible}
                  onClick={() => selectHospital(h.id)}
                  className="text-left min-w-0 flex-1 cursor-pointer disabled:cursor-default"
                >
                  <div className="flex items-center gap-1.5">
                    {item.eligible ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1FD187] shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-[#FF3B30] shrink-0" />
                    )}
                    <span className="font-semibold text-white/95 truncate">{h.name}</span>
                  </div>
                  <div className="font-mono-telemetry text-[10px] text-white/60 mt-0.5">
                    {h.tier} · {item.distanceKm} km · {item.etaMin} min ETA
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleHospitalDivert(h.id)}
                  className={`shrink-0 px-2 py-1 rounded text-[10px] font-mono-telemetry font-bold border transition-colors cursor-pointer ${
                    h.divertOverride
                      ? 'bg-[#FF3B30] text-white border-[#FF3B30]'
                      : 'bg-white/5 text-white/75 border-white/20 hover:border-[#FF3B30]'
                  }`}
                >
                  {h.divertOverride ? 'DIVERT ON' : 'Divert/Full'}
                </button>
              </div>

              {/* Capability Badges + Heartbeat-Age Ring */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5 font-mono-telemetry text-[10px]">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/50 border border-white/15 text-white/85">
                    <BedDouble className="w-3 h-3 text-[#FFB400]" />
                    {h.icuBedsAvailable} ICU
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                      h.hasCT
                        ? 'bg-[#1FD187]/10 border-[#1FD187]/30 text-[#1FD187]'
                        : 'bg-[#FF3B30]/15 border-[#FF3B30]/40 text-[#FF3B30]'
                    }`}
                  >
                    <Scan className="w-3 h-3" />
                    {h.hasCT ? 'CT' : 'No CT'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                      h.hasBloodBank
                        ? 'bg-[#1FD187]/10 border-[#1FD187]/30 text-[#1FD187]'
                        : 'bg-[#FF3B30]/15 border-[#FF3B30]/40 text-[#FF3B30]'
                    }`}
                  >
                    <Droplets className="w-3 h-3" />
                    {h.hasBloodBank ? 'Blood' : 'No Blood'}
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 font-mono-telemetry text-[10px] text-white/70">
                  <HeartbeatRing ageSec={h.heartbeatAgeSec} />
                  <span>{formatHeartbeatTtl(h.heartbeatAgeSec)}</span>
                </div>
              </div>

              {!item.eligible && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
                  {item.exclusionReasons.map((reason) => (
                    <span
                      key={reason}
                      className="px-2 py-0.5 rounded bg-[#FF3B30]/20 border border-[#FF3B30]/50 text-[#FF3B30] font-mono-telemetry text-[10px] font-bold"
                    >
                      {shortChipLabel(reason)}
                    </span>
                  ))}
                  <span className="text-[10px] text-white/70 font-mono-telemetry">
                    Excluded: {item.exclusionReasons.join(' · ')}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
