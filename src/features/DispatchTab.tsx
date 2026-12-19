import React from 'react';
import { CheckCircle2, Navigation, Play, SkipForward, Truck } from 'lucide-react';
import { CITIES, DISPATCH_STEPS, selectNearestAmbulance } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

export const DispatchTab: React.FC = () => {
  const {
    cityId,
    crashCoords,
    classification,
    dispatchStatus,
    assignedAmbulanceId,
    rankedHospitals,
    selectedHospitalId,
    goldenHourStopped,
    goldenHourElapsedSec,
    startDispatch,
    advanceDispatchStep,
  } = useVexoraStore();

  const city = CITIES[cityId];
  const nearest = selectNearestAmbulance(city.ambulances, crashCoords, classification.severity);
  const assignedAmb =
    city.ambulances.find((a) => a.id === assignedAmbulanceId) ?? nearest?.ambulance;
  const targetHospital = rankedHospitals.find((r) => r.hospital.id === selectedHospitalId);

  const currentIdx = DISPATCH_STEPS.findIndex((s) => s.status === dispatchStatus);
  const etaMin =
    dispatchStatus === 'arrived'
      ? 0
      : Math.max(
          1,
          Math.round(
            ((nearest?.etaToSceneMin ?? 5) + (targetHospital?.etaMin ?? 8)) *
              (1 - Math.max(0, currentIdx) / DISPATCH_STEPS.length),
          ),
        );

  return (
    <div className="space-y-4 text-xs">
      {/* Assigned Ambulance Card */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[#FFB400]">
            <Truck className="w-4 h-4" />
            {assignedAmb?.callsign ?? '108-ALS'} (Illustrative)
          </span>
          <span className="font-mono-telemetry text-[10px] px-2 py-0.5 rounded bg-black/50 border border-white/15">
            {assignedAmb?.type ?? 'ALS'} UNIT
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono-telemetry pt-1">
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">EST. TOTAL ETA</div>
            <div className="text-base font-bold text-[#F4F1EA]">
              {dispatchStatus === 'arrived' ? 'ARRIVED' : `${etaMin} min`}
            </div>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/10">
            <div className="text-[10px] text-white/55">TARGET ER</div>
            <div className="text-[11px] font-bold text-[#1FD187] truncate">
              {targetHospital?.hospital.name ?? 'Select ER in Triage'}
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        {dispatchStatus === 'idle' ? (
          <button
            type="button"
            onClick={startDispatch}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold hover:bg-[#ffc333] transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Dispatch Nearest Ambulance
          </button>
        ) : (
          <button
            type="button"
            disabled={dispatchStatus === 'arrived'}
            onClick={advanceDispatchStep}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-[#1FD187] text-[#0B0D10] font-display font-bold hover:bg-[#32e098] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            {dispatchStatus === 'arrived' ? 'Arrived at ER' : 'Advance Dispatch Stage'}
          </button>
        )}
      </div>

      {/* Status Timeline */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
          Dispatch Lifecycle
        </div>
        <div className="space-y-2">
          {DISPATCH_STEPS.map((step, idx) => {
            const done = currentIdx > idx || dispatchStatus === 'arrived';
            const active = currentIdx === idx && dispatchStatus !== 'arrived';
            return (
              <div
                key={step.status}
                className={`flex items-center justify-between p-2 rounded border ${
                  active
                    ? 'border-[#FFB400] bg-[#FFB400]/10 text-[#FFB400]'
                    : done
                      ? 'border-[#1FD187]/40 bg-[#1FD187]/10 text-[#1FD187]'
                      : 'border-white/10 bg-black/30 text-white/45'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" />
                  )}
                  <span>{step.label}</span>
                </div>
                <span className="font-mono-telemetry text-[10px]">
                  {done ? 'DONE' : active ? 'ACTIVE' : 'PENDING'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {goldenHourStopped && (
        <div className="rounded-lg border border-[#1FD187] bg-[#1FD187]/15 p-3 text-[#1FD187] font-semibold">
          Rider arrived at ER. Golden Hour Clock stopped at SIM{' '}
          {Math.floor(goldenHourElapsedSec / 60)
            .toString()
            .padStart(2, '0')}
          :{(goldenHourElapsedSec % 60).toString().padStart(2, '0')}.
        </div>
      )}
    </div>
  );
};
