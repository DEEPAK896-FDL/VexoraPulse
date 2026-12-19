import React from 'react';
import { BatteryCharging, CheckCircle2, Radio, Send, XCircle } from 'lucide-react';
import { getSupercapSnapshot, useVexoraStore } from '../store/useVexoraStore';
import type { NetworkQuality } from '../engine';

export const AlertCascadeTab: React.FC = () => {
  const {
    networkQuality,
    setNetworkQuality,
    cascadeAttempts,
    cascadeDeliveredVia,
    smsPayload,
    parsedWebhook,
    supercapDrainSec,
    triggerCascade,
  } = useVexoraStore();

  const supercap = getSupercapSnapshot(supercapDrainSec);

  return (
    <div className="space-y-4 text-xs">
      {/* Network Toggle */}
      <div>
        <div className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60 mb-2">
          Cellular Network Condition
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['good', 'Good 4G'],
              ['weak', 'Weak 4G'],
              ['dead', 'Dead Zone'],
            ] as [NetworkQuality, string][]
          ).map(([q, label]) => (
            <button
              key={q}
              type="button"
              onClick={() => setNetworkQuality(q)}
              className={`py-2 px-2 rounded-md border font-semibold transition-colors cursor-pointer ${
                networkQuality === q
                  ? q === 'dead'
                    ? 'bg-[#FF3B30] text-white border-[#FF3B30]'
                    : q === 'weak'
                      ? 'bg-[#FFB400] text-[#0B0D10] border-[#FFB400]'
                      : 'bg-[#1FD187] text-[#0B0D10] border-[#1FD187]'
                  : 'bg-white/5 text-white/80 border-white/15 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Trigger / Re-run Cascade */}
      <button
        type="button"
        onClick={triggerCascade}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-xs hover:bg-[#ffc333] transition-colors cursor-pointer"
      >
        <Send className="w-3.5 h-3.5" />
        Simulate Alert Cascade ({networkQuality.toUpperCase()})
      </button>

      {/* Packet Path Trace */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
            4G HTTPS (3 retries / 5s) → SMS Fallback
          </span>
          {cascadeDeliveredVia && (
            <span className="font-mono-telemetry text-[10px] px-2 py-0.5 rounded bg-[#1FD187]/20 text-[#1FD187] font-bold">
              {cascadeDeliveredVia}
            </span>
          )}
        </div>

        {cascadeAttempts.length === 0 ? (
          <p className="text-[11px] text-white/55">
            Click &ldquo;Simulate Alert Cascade&rdquo; or trigger a crash in Decision Lab to trace
            packet delivery.
          </p>
        ) : (
          <div className="space-y-1.5">
            {cascadeAttempts.map((a) => (
              <div
                key={a.attempt}
                className="flex items-start gap-2 p-2 rounded bg-black/40 border border-white/10"
              >
                {a.status === 'delivered' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FD187] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-[#FF3B30] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between font-mono-telemetry text-[10px]">
                    <span className="font-bold text-white/90">
                      #{a.attempt} · {a.channel}
                    </span>
                    <span className="text-white/55">{a.elapsedMs} ms</span>
                  </div>
                  <div className="text-[11px] text-white/75 mt-0.5">{a.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compressed <=160-char SMS Payload & Webhook Parse */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-telemetry uppercase tracking-wider text-white/60">
            <Radio className="w-3.5 h-3.5 text-[#FFB400]" />
            Compressed SMS Fallback Payload
          </span>
          <span
            className={`font-mono-telemetry text-[11px] font-bold ${
              smsPayload.length <= 160 ? 'text-[#1FD187]' : 'text-[#FF3B30]'
            }`}
          >
            {smsPayload.length} / 160 chars
          </span>
        </div>
        <div className="p-2.5 rounded bg-black/60 border border-white/15 font-mono-telemetry text-[11px] text-[#FFB400] break-all">
          {smsPayload}
        </div>
        {parsedWebhook && (
          <div className="space-y-1 pt-1">
            <div className="text-[10px] font-mono-telemetry uppercase text-white/55">
              Decoded GSM Webhook JSON
            </div>
            <pre className="p-2 rounded bg-black/60 border border-white/10 font-mono-telemetry text-[10px] text-[#1FD187] overflow-x-auto">
              {JSON.stringify(parsedWebhook, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Supercapacitor Charge Indicator */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-xs text-[#F4F1EA]">
            <BatteryCharging className="w-4 h-4 text-[#FFB400]" />
            Supercapacitor Hold-Up
          </span>
          <span className="font-mono-telemetry text-xs font-bold text-[#FFB400]">
            {supercap.chargePercent}% · {supercap.remainingSeconds}s left
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-black/60 overflow-hidden border border-white/10">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${supercap.chargePercent}%`,
              backgroundColor:
                supercap.chargePercent > 40
                  ? '#1FD187'
                  : supercap.chargePercent > 15
                    ? '#FFB400'
                    : '#FF3B30',
            }}
          />
        </div>

        <div className="p-2 rounded bg-black/40 border border-white/10 font-mono-telemetry text-[10px] text-white/80 space-y-1">
          <div>
            {supercap.topology} = <strong>{supercap.capacitanceF}F</strong>,{' '}
            <strong>{supercap.maxVoltageV}V</strong> max →{' '}
            <strong>~{supercap.usableJoules}J</strong> usable (to {supercap.cutoffVoltageV}V cutoff)
          </div>
          <div className="text-white/60">{supercap.claimNote}</div>
        </div>
      </div>
    </div>
  );
};
