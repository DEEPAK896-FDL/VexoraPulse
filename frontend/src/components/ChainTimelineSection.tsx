import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { DATA_SOURCES } from '../data/sources';

interface ChainLink {
  number: string;
  title: string;
  brokenLink: string;
  fixTitle: string;
  fixDescription: string;
  statValue: string;
  statLabel: string;
  citation: string;
  icon: React.ReactNode;
  accent: string;
}

const CHAIN_LINKS: ChainLink[] = [
  {
    number: '01',
    title: 'Unconscious Rider',
    brokenLink: "Pinned or unconscious riders can't unlock a phone or dial 108.",
    fixTitle: 'Autonomous 200Hz Chassis IMU',
    fixDescription:
      'Path A: 4–7G + >60° lean + <5°/s for 10s → 15s 85dB cancel window. Path B: >7G + <5°/s → immediate alert.',
    statValue: DATA_SOURCES.unconscious_delay.statValue,
    statLabel: DATA_SOURCES.unconscious_delay.statLabel,
    citation: DATA_SOURCES.unconscious_delay.citation,
    icon: <AlertTriangle className="w-5 h-5" />,
    accent: '#FF3B30',
  },
  {
    number: '02',
    title: 'False Alarms & Blind Spots',
    brokenLink: 'Potholes, flyover GPS drift, and upright ejections defeat naive apps.',
    fixTitle: 'Physics-Gated Logic Circuit',
    fixDescription:
      'GPS jumps without IMU impact are rejected; >7G + immobility triggers even if upright (bike-mounted sensor; helmet BLE = future work).',
    statValue: DATA_SOURCES.false_alarms.statValue,
    statLabel: DATA_SOURCES.false_alarms.statLabel,
    citation: DATA_SOURCES.false_alarms.citation,
    icon: <Activity className="w-5 h-5" />,
    accent: '#FFB400',
  },
  {
    number: '03',
    title: 'Dead Zones & Wrong ERs',
    brokenLink: '4G dead zones drop alerts; nearest-hospital routing lacks CT or Blood Bank.',
    fixTitle: '4G → ≤160c SMS + 4h ER Heartbeat',
    fixDescription:
      '3 HTTPS retries in 5s fallback to ≤160-char SMS on a 5F/5.4V (~45J) supercap (~10s TX). Explainable triage auto-expires stale ERs after 4h.',
    statValue: DATA_SOURCES.sms_fallback.statValue,
    statLabel: DATA_SOURCES.sms_fallback.statLabel,
    citation: DATA_SOURCES.sms_fallback.citation,
    icon: <Radio className="w-5 h-5" />,
    accent: '#FFB400',
  },
  {
    number: '04',
    title: 'No Privacy-Safe Black Box',
    brokenLink: 'Continuous GPS tracking invades rider privacy.',
    fixTitle: '15s RAM Ring-Buffer, 0 Routine Bytes',
    fixDescription:
      'Overwrites in volatile RAM every 15s (0 B to flash during normal riding); dumps pre-crash vector only on crash trigger.',
    statValue: DATA_SOURCES.privacy_zero_bytes.statValue,
    statLabel: DATA_SOURCES.privacy_zero_bytes.statLabel,
    citation: DATA_SOURCES.privacy_zero_bytes.citation,
    icon: <ShieldCheck className="w-5 h-5" />,
    accent: '#1FD187',
  },
];

interface ChainTimelineSectionProps {
  activeIndex: number;
  onEnterConsole: (startDemo?: boolean) => void;
}

const ChainTimelineSection: React.FC<ChainTimelineSectionProps> = ({
  activeIndex,
  onEnterConsole,
}) => {
  return (
    <div className="grid lg:grid-cols-12 gap-8">
      {/* Sticky Progress Rail */}
      <aside className="lg:col-span-4">
        <div className="lg:sticky lg:top-24 space-y-3">
          <div className="text-xs font-mono-telemetry uppercase tracking-widest text-[#1F242D]">
            The 4 Broken Links
          </div>
          <h2 className="font-display text-2xl font-bold">
            Why riders lose the Golden Hour
          </h2>
          <div className="space-y-2 pt-1">
            {CHAIN_LINKS.map((link, idx) => {
              const isActive = idx === activeIndex;
              return (
                <a
                  key={link.number}
                  href={`#link-${link.number}`}
                  className={`flex items-center gap-3 p-2.5 rounded-md border transition-all ${
                    isActive
                      ? 'bg-[#0B0D10] text-[#F4F1EA] border-[#0B0D10] shadow-md'
                      : 'bg-white text-[#0B0D10] border-[#0B0D10]/20 hover:bg-[#F4F1EA]'
                  }`}
                >
                  <span
                    className="font-mono-telemetry text-xs font-bold px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: isActive ? link.accent : 'rgba(11,13,16,0.08)',
                      color: '#0B0D10',
                    }}
                  >
                    {link.number}
                  </span>
                  <span className="text-sm font-semibold">{link.title}</span>
                </a>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Tightened Timeline Cards */}
      <div className="lg:col-span-8 space-y-6">
        {CHAIN_LINKS.map((link, idx) => (
          <article
            key={link.number}
            id={`link-${link.number}`}
            data-chain-index={idx}
            className="rounded-xl border-2 border-[#0B0D10] bg-white p-5 sm:p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-2 font-mono-telemetry text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#0B0D10] text-[#F4F1EA]">
                <span style={{ color: link.accent }}>{link.icon}</span>
                Link {link.number} · {link.title}
              </div>
              <span className="text-[11px] font-mono-telemetry text-[#1F242D]">
                {link.citation}
              </span>
            </div>

            <p className="text-sm sm:text-base font-semibold text-[#B42318] mb-3">
              Problem: {link.brokenLink}
            </p>

            <div className="p-3.5 rounded-lg bg-[#F4F1EA] border border-[#0B0D10]/15 mb-4">
              <h3 className="font-display text-lg font-bold mb-1">{link.fixTitle}</h3>
              <p className="text-sm text-[#1F242D] leading-relaxed">{link.fixDescription}</p>
            </div>

            <div className="flex items-baseline gap-3 border-t border-[#0B0D10]/10 pt-3">
              <span
                className="font-mono-telemetry text-2xl sm:text-3xl font-bold"
                style={{
                  color:
                    link.accent === '#1FD187'
                      ? '#0B6E43'
                      : link.accent === '#FFB400'
                        ? '#8A5A00'
                        : '#B42318',
                }}
              >
                {link.statValue}
              </span>
              <span className="text-xs sm:text-sm text-[#1F242D]">{link.statLabel}</span>
            </div>
          </article>
        ))}

        {/* Bottom CTA */}
        <div className="rounded-xl border-2 border-[#0B0D10] bg-[#0B0D10] text-[#F4F1EA] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold">
              Inspect every link in the live ops console
            </h3>
            <p className="text-xs sm:text-sm text-white/75 mt-1">
              Test Path A/B logic gates, 4G-to-SMS failover, 4h hospital TTL, and /sos geofencing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEnterConsole(false)}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm hover:bg-[#ffc333] transition-colors cursor-pointer"
          >
            Enter Live Console
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChainTimelineSection;
