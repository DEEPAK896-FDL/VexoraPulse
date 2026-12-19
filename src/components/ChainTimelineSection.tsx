import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Radio,
  ShieldCheck,
} from 'lucide-react';

interface ChainLink {
  number: string;
  title: string;
  brokenLink: string;
  fixTitle: string;
  fixDescription: string;
  statValue: string;
  statLabel: string;
  sourcePlaceholder: string;
  icon: React.ReactNode;
  accent: string;
}

const CHAIN_LINKS: ChainLink[] = [
  {
    number: '01',
    title: 'Unconscious Rider',
    brokenLink: "An unconscious or pinned rider can't unlock a phone or dial 108.",
    fixTitle: 'Autonomous 200Hz Chassis IMU',
    fixDescription:
      'Dual-path crash classifier runs directly on the bike-mounted MCU. Path A verifies 4–7G + >60° lean + <5°/s immobility for 10s with a 15s 85dB handlebar cancel window; Path B fires immediately on >7G impact + immobility.',
    statValue: '14–22 min',
    statLabel: 'Typical delay before first emergency call on late-night highways',
    sourcePlaceholder: 'Source: [MoRTH/NCRB report, year]',
    icon: <AlertTriangle className="w-5 h-5" />,
    accent: '#FF3B30',
  },
  {
    number: '02',
    title: 'False Alarms & Blind Spots',
    brokenLink: 'Potholes, flyover GPS multipath drift, and upright ejections defeat naive triggers.',
    fixTitle: 'Physics-Gated Verdict Trace',
    fixDescription:
      'GPS speed jumps without physical G-force are rejected. Potholes fail the immobility gate. Abrupt >7G impact + <5°/s immobility triggers even if the bike remains upright (bike-mounted sensor; helmet BLE = future work).',
    statValue: '0',
    statLabel: 'False dispatches from GPS-only drift or 3.2G pothole jolts',
    sourcePlaceholder: 'Source: [MoRTH/NCRB report, year]',
    icon: <Activity className="w-5 h-5" />,
    accent: '#FFB400',
  },
  {
    number: '03',
    title: 'Dead Zones & Wrong Hospitals',
    brokenLink: '4G dead zones drop alerts, and nearest-hospital routing dumps critical riders at clinics without CT or Blood Bank.',
    fixTitle: '4G -> ≤160-char SMS + 4h ER Heartbeat',
    fixDescription:
      'Three 4G HTTPS retries in 5s auto-fallback to a compressed ≤160-char SMS powered by a 5F / 5.4V (~45J) supercap (~10s TX). Explainable triage matches severity to live ICU, CT & blood bank capacity with 4h auto-expiry.',
    statValue: '≤160 chars',
    statLabel: 'Compressed GSM fallback payload when 4G fails in highway dead zones',
    sourcePlaceholder: 'Source: [MoRTH/NCRB report, year]',
    icon: <Radio className="w-5 h-5" />,
    accent: '#FFB400',
  },
  {
    number: '04',
    title: 'Zero Privacy-Safe Black Box',
    brokenLink: 'Continuous GPS tracking invades rider privacy, leaving insurers and highway engineers without crash-vector evidence.',
    fixTitle: '15s RAM Ring-Buffer, 0 Routine Bytes',
    fixDescription:
      'Telemetry overwrites in volatile RAM every 15 seconds—zero bytes written to flash during normal riding. Only on crash trigger is the 15s pre-crash braking & impact vector dumped to flash and anonymized for corridor black-spot mapping.',
    statValue: '0 B',
    statLabel: 'Written to flash during normal riding (15s volatile RAM ring-buffer)',
    sourcePlaceholder: 'Source: [MoRTH/NCRB report, year]',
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="grid lg:grid-cols-12 gap-10">
      {/* Sticky Progress Rail */}
      <aside className="lg:col-span-4">
        <div className="lg:sticky lg:top-24 space-y-4">
          <div className="text-xs font-mono-telemetry uppercase tracking-widest text-[#0B0D10]/60">
            The 4 Broken Links
          </div>
          <h2 className="font-display text-2xl font-bold">
            Why riders lose the Golden Hour
          </h2>
          <div className="space-y-2 pt-2">
            {CHAIN_LINKS.map((link, idx) => {
              const isActive = idx === activeIndex;
              return (
                <a
                  key={link.number}
                  href={`#link-${link.number}`}
                  className={`flex items-center gap-3 p-3 rounded-md border transition-all ${
                    isActive
                      ? 'bg-[#0B0D10] text-[#F4F1EA] border-[#0B0D10] shadow-md'
                      : 'bg-white/60 text-[#0B0D10]/75 border-[#0B0D10]/15 hover:bg-white'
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

      {/* Animated Timeline Cards */}
      <div className="lg:col-span-8 space-y-8">
        {CHAIN_LINKS.map((link, idx) => (
          <motion.article
            key={link.number}
            id={`link-${link.number}`}
            data-chain-index={idx}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35 }}
            className="rounded-xl border-2 border-[#0B0D10] bg-white p-6 sm:p-8 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-2 font-mono-telemetry text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#0B0D10] text-[#F4F1EA]">
                <span style={{ color: link.accent }}>{link.icon}</span>
                Broken Link {link.number} · {link.title}
              </div>
              <span className="text-xs font-mono-telemetry text-[#0B0D10]/60">
                {link.sourcePlaceholder}
              </span>
            </div>

            <p className="text-base sm:text-lg font-semibold text-[#B42318] mb-4">
              Problem: {link.brokenLink}
            </p>

            <div className="p-4 rounded-lg bg-[#F4F1EA] border border-[#0B0D10]/15 mb-5">
              <div className="text-xs font-mono-telemetry uppercase tracking-wider text-[#0B0D10]/60 mb-1">
                VexoraPulse Engineering Response
              </div>
              <h3 className="font-display text-xl font-bold mb-1.5">{link.fixTitle}</h3>
              <p className="text-sm sm:text-base text-[#0B0D10]/80 leading-relaxed">
                {link.fixDescription}
              </p>
            </div>

            <div className="flex items-baseline gap-4 border-t border-[#0B0D10]/10 pt-4">
              <span
                className="font-mono-telemetry text-3xl sm:text-4xl font-bold"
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
              <span className="text-sm text-[#0B0D10]/75">{link.statLabel}</span>
            </div>
          </motion.article>
        ))}

        {/* Bottom CTA */}
        <div className="rounded-xl border-2 border-[#0B0D10] bg-[#0B0D10] text-[#F4F1EA] p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="font-mono-telemetry text-xs text-[#FFB400] uppercase tracking-wider mb-1">
              Interactive Hardware &amp; Dispatch Simulator
            </div>
            <h3 className="font-display text-2xl font-bold">
              Inspect every link in the live ops console
            </h3>
            <p className="text-sm text-white/70 mt-1">
              Test Path A/B thresholds, 4G-to-SMS failover, 4h hospital TTL expiry, and 150 m
              bystander geofencing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEnterConsole(false)}
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-base hover:bg-[#ffc333] transition-colors cursor-pointer"
          >
            Enter Live Console
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChainTimelineSection;
