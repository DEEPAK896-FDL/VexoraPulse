import React, { useState } from 'react';
import {
  Clock,
  LogOut,
  MapPin,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  UserCheck,
  Wifi,
  WifiLow,
  WifiOff,
} from 'lucide-react';
import { CITY_LIST, computeModelledManualBaselineMin } from '../engine';
import type { CityId, NetworkQuality } from '../engine';
import { ROLE_META } from '../features/auth/roles';
import { useVexoraStore } from '../store/useVexoraStore';
import { BrandLogo } from './BrandLogo';

function formatSimTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface TopBarProps {
  onSignOut?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onSignOut }) => {
  const {
    cityId,
    setCity,
    goldenHourElapsedSec,
    goldenHourRunning,
    goldenHourStopped,
    simSpeedFactor,
    setSimSpeedFactor,
    baselineAssumptions,
    updateBaselineAssumptions,
    networkQuality,
    setNetworkQuality,
    demoModeActive,
    demoElapsedSec,
    startDemoMode,
    stopDemoMode,
    resetAll,
    exitToLanding,
    userRole,
    userDisplayName,
    dataSourceMode,
    apiOfflineFallback,
  } = useVexoraStore();

  const [showBaselinePopover, setShowBaselinePopover] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  const modelledBaselineMin = computeModelledManualBaselineMin(baselineAssumptions);

  const cycleNetwork = () => {
    const order: NetworkQuality[] = ['good', 'weak', 'dead'];
    const next = order[(order.indexOf(networkQuality) + 1) % order.length];
    setNetworkQuality(next);
  };

  const netChip =
    networkQuality === 'good'
      ? {
          label: '4G GOOD',
          cls: 'border-[#1FD187]/40 bg-[#1FD187]/10 text-[#1FD187]',
          icon: <Wifi className="w-3.5 h-3.5" />,
        }
      : networkQuality === 'weak'
        ? {
            label: '4G WEAK',
            cls: 'border-[#FFB400]/40 bg-[#FFB400]/10 text-[#FFB400]',
            icon: <WifiLow className="w-3.5 h-3.5" />,
          }
        : {
            label: 'DEAD ZONE',
            cls: 'border-[#FF3B30]/50 bg-[#FF3B30]/15 text-[#FF3B30]',
            icon: <WifiOff className="w-3.5 h-3.5" />,
          };

  const isClockIdle = !goldenHourRunning && !goldenHourStopped && goldenHourElapsedSec === 0;

  return (
    <header className="relative z-30 bg-[#0B0D10] border-b border-white/15 px-2.5 sm:px-4 py-2 flex flex-col md:flex-row md:flex-nowrap md:items-center md:justify-between gap-2 text-[#F4F1EA] shrink-0">
      {/* Row 1 (always single row on 390px): Logo + City + Golden Hour Clock */}
      <div className="flex items-center justify-between md:justify-start gap-2 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exitToLanding}
            onMouseDown={(e) => e.preventDefault()}
            title="Back to 60-Minute Chain story"
            className="text-left hover:opacity-90 transition-opacity cursor-pointer"
          >
            <BrandLogo theme="dark" compact />
          </button>

          <label className="inline-flex items-center gap-1 text-xs bg-white/5 border border-white/15 rounded-md px-1.5 py-1">
            <MapPin className="w-3 h-3 text-[#FFB400] shrink-0" />
            <span className="sr-only">Select Tamil Nadu City</span>
            <select
              aria-label="Select City"
              value={cityId}
              onChange={(e) => setCity(e.target.value as CityId)}
              className="bg-transparent text-[#F4F1EA] font-semibold text-xs focus:outline-none cursor-pointer"
            >
              {CITY_LIST.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#0B0D10] text-[#F4F1EA]">
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Simulated Golden Hour Clock */}
        <div className="relative flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/15 shrink-0">
          <Clock
            className={`w-3.5 h-3.5 shrink-0 ${
              goldenHourRunning
                ? 'text-[#FF3B30]'
                : goldenHourStopped
                  ? 'text-[#1FD187]'
                  : 'text-[#FFB400]'
            }`}
          />
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span
              data-testid="golden-hour-clock"
              className={`font-mono-telemetry font-bold text-xs ${
                isClockIdle ? 'text-[#1FD187]' : 'text-[#F4F1EA]'
              }`}
            >
              {isClockIdle
                ? 'READY'
                : `SIM ${formatSimTimer(goldenHourElapsedSec)} · demo x${simSpeedFactor}`}
            </span>
            <span className="text-[10px] font-mono-telemetry text-white/65 hidden lg:inline">
              · {modelledBaselineMin}m 108 (modelled)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowBaselinePopover((v) => !v)}
            onMouseDown={(e) => e.preventDefault()}
            aria-label="Edit manual 108 baseline assumptions"
            title="Edit modelled manual 108 baseline & sim speed"
            className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-[#FFB400] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          {showBaselinePopover && (
            <div className="absolute top-full right-0 md:left-0 md:right-auto mt-2 w-72 rounded-lg border border-white/20 bg-[#12161C] p-4 shadow-2xl z-50 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-[#FFB400]">
                  Simulated Clock &amp; Baseline
                </span>
                <button
                  type="button"
                  onClick={() => setShowBaselinePopover(false)}
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>

              <label className="block space-y-1 pb-2 border-b border-white/10">
                <div className="flex justify-between text-white/85">
                  <span>Sim speed (1s real = N s sim)</span>
                  <span className="font-mono-telemetry text-[#1FD187] font-bold">
                    x{simSpeedFactor}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Simulated clock speed factor"
                  min={5}
                  max={60}
                  step={5}
                  value={simSpeedFactor}
                  onChange={(e) => setSimSpeedFactor(Number(e.target.value))}
                  className="w-full accent-[#1FD187]"
                />
              </label>

              <p className="text-[11px] text-white/65">
                Modelled manual 108 baseline when rider is unconscious:
              </p>
              {(
                [
                  ['manualDiscoveryMin', 'Unconscious discovery delay (min)'],
                  ['manual108CallQueueMin', '108 call & location triage (min)'],
                  ['manualAmbulanceDispatchMin', 'Ambulance dispatch & travel (min)'],
                  ['wrongHospitalTransferPenaltyMin', 'Wrong-ER transfer penalty (min)'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block space-y-1">
                  <div className="flex justify-between text-white/80">
                    <span>{label}</span>
                    <span className="font-mono-telemetry text-[#FFB400]">
                      {baselineAssumptions[key]}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={35}
                    value={baselineAssumptions[key]}
                    onChange={(e) =>
                      updateBaselineAssumptions({ [key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#FFB400]"
                  />
                </label>
              ))}
              <div className="pt-2 border-t border-white/10 flex justify-between font-mono-telemetry">
                <span>Total modelled baseline:</span>
                <span className="font-bold text-[#FFB400]">{modelledBaselineMin} min</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2 on 390px / Right cluster on md+ (1024px+): Network + Demo Mode + Reset + Role Badge */}
      <div className="flex items-center justify-between md:justify-end gap-1.5 shrink-0">
        {dataSourceMode === 'api' && apiOfflineFallback && (
          <span
            data-testid="api-offline-chip"
            className="inline-flex items-center px-2 py-1 rounded-md border border-[#FFB400]/50 bg-[#FFB400]/15 text-[#FFB400] font-mono-telemetry text-[10px] font-bold whitespace-nowrap"
          >
            API offline - simulation
          </span>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleNetwork}
            onMouseDown={(e) => e.preventDefault()}
            title="Click to toggle network quality (Good / Weak / Dead zone)"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-mono-telemetry font-semibold transition-colors cursor-pointer whitespace-nowrap ${netChip.cls}`}
          >
            {netChip.icon}
            <span className="hidden xl:inline">{netChip.label}</span>
          </button>

          {!demoModeActive ? (
            <button
              type="button"
              onClick={startDemoMode}
              onMouseDown={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-xs hover:bg-[#ffc333] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Demo Mode</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopDemoMode}
              onMouseDown={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#FF3B30] text-white font-display font-bold text-xs hover:bg-[#e5352b] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop ({demoElapsedSec}s)
            </button>
          )}

          <button
            type="button"
            onClick={resetAll}
            onMouseDown={(e) => e.preventDefault()}
            title="Reset simulation to initial state"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/85 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Role Badge & Sign-Out Menu (always visible, never clipped at 1024px) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowAccountMenu((v) => !v)}
            onMouseDown={(e) => e.preventDefault()}
            aria-label="Account and role menu"
            data-testid="role-badge"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-[#1FD187]/40 bg-[#1FD187]/10 text-[#1FD187] font-mono-telemetry text-[11px] font-bold hover:bg-[#1FD187]/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{ROLE_META[userRole].badge}</span>
          </button>

          {showAccountMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-white/20 bg-[#12161C] p-3 shadow-2xl z-50 space-y-2.5 text-xs">
              <div className="border-b border-white/10 pb-2">
                <div className="font-semibold text-[#F4F1EA] truncate">{userDisplayName}</div>
                <div className="font-mono-telemetry text-[10px] text-[#FFB400]">
                  {ROLE_META[userRole].label}
                </div>
              </div>
              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAccountMenu(false);
                    onSignOut();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-[#FF3B30]/15 border border-[#FF3B30]/40 text-[#FF3B30] font-semibold hover:bg-[#FF3B30]/25 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {userRole === 'judge' ? 'Exit Demo / Sign In' : 'Sign Out'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
