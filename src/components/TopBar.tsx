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

function formatTimer(totalSec: number): string {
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
    <header className="relative z-30 bg-[#0B0D10] border-b border-white/15 px-3 sm:px-4 py-2 flex flex-nowrap items-center justify-between gap-2 text-[#F4F1EA] shrink-0">
      {/* Left: Logo + City Selector */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={exitToLanding}
          title="Back to 60-Minute Chain story"
          className="text-left hover:opacity-90 transition-opacity cursor-pointer"
        >
          <BrandLogo theme="dark" compact />
        </button>

        <div className="h-5 w-px bg-white/15 hidden sm:block" />

        <label className="inline-flex items-center gap-1.5 text-xs bg-white/5 border border-white/15 rounded-md px-2 py-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#FFB400] shrink-0" />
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

      {/* Center: GOLDEN HOUR CLOCK (READY state when idle) */}
      <div className="relative flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/5 border border-white/15 shrink-0">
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
          <span className="text-[10px] font-mono-telemetry uppercase tracking-wider text-white/60 hidden xl:inline">
            Golden Hour
          </span>
          <span
            data-testid="golden-hour-clock"
            className={`font-mono-telemetry font-bold text-xs sm:text-sm ${
              isClockIdle ? 'text-[#1FD187]' : 'text-[#F4F1EA]'
            }`}
          >
            {isClockIdle ? 'READY' : formatTimer(goldenHourElapsedSec)}
          </span>
          <span className="text-[10px] font-mono-telemetry text-white/65 hidden md:inline">
            · {modelledBaselineMin}m 108 baseline (modelled)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowBaselinePopover((v) => !v)}
          aria-label="Edit manual 108 baseline assumptions"
          title="Edit modelled manual 108 baseline assumptions"
          className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-[#FFB400] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        {showBaselinePopover && (
          <div className="absolute top-full left-0 mt-2 w-72 rounded-lg border border-white/20 bg-[#12161C] p-4 shadow-2xl z-50 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm text-[#FFB400]">
                Manual 108 Baseline (Modelled)
              </span>
              <button
                type="button"
                onClick={() => setShowBaselinePopover(false)}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-[11px] text-white/65">
              Illustrative baseline assumptions for comparison when rider is unconscious.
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

      {/* Right: Network Chip + Demo Mode + Reset */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={cycleNetwork}
          title="Click to toggle network quality (Good / Weak / Dead zone)"
          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-mono-telemetry font-semibold transition-colors cursor-pointer whitespace-nowrap ${netChip.cls}`}
        >
          {netChip.icon}
          <span className="hidden lg:inline">{netChip.label}</span>
        </button>

        {!demoModeActive ? (
          <button
            type="button"
            onClick={startDemoMode}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-xs hover:bg-[#ffc333] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Demo Mode</span>
            <span className="sm:hidden">Demo</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopDemoMode}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#FF3B30] text-white font-display font-bold text-xs hover:bg-[#e5352b] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop ({demoElapsedSec}s)
          </button>
        )}

        <button
          type="button"
          onClick={resetAll}
          title="Reset simulation to initial state"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/85 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>

        {/* Role Badge & Sign-Out Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAccountMenu((v) => !v)}
            aria-label="Account and role menu"
            data-testid="role-badge"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md border border-[#1FD187]/40 bg-[#1FD187]/10 text-[#1FD187] font-mono-telemetry text-[11px] font-bold hover:bg-[#1FD187]/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{ROLE_META[userRole].badge}</span>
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
