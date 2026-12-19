import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { RunCrashHero } from './RunCrashHero';

const ChainTimelineSection = lazy(() => import('./ChainTimelineSection'));

interface LandingPageProps {
  onEnterConsole: (startDemo?: boolean) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterConsole }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showTimeline, setShowTimeline] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );
  const timelineTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || showTimeline) return;
    const el = timelineTriggerRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShowTimeline(true);
          obs.disconnect();
        }
      },
      { rootMargin: '150px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [showTimeline]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !showTimeline) return;
    const sections = Array.from(document.querySelectorAll('[data-chain-index]'));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-chain-index'));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 },
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [showTimeline]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0B0D10] vp-paper-grid vp-paper-grain selection:bg-[#FFB400] selection:text-[#0B0D10]">
      <div className="h-2 w-full vp-hazard-stripe" aria-hidden="true" />

      <header className="sticky top-0 z-30 bg-[#F4F1EA] border-b border-[#0B0D10]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo theme="light" />
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono-telemetry px-2.5 py-1 rounded border border-[#0B0D10]/25 bg-white text-[#0B0D10]">
              <span className="w-2 h-2 rounded-full bg-[#0F8A56]" />
              TAMIL NADU CORRIDORS: CBE · MAA · IXM · TRZ
            </span>
            <button
              type="button"
              onClick={() => onEnterConsole(false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0B0D10] text-[#F4F1EA] font-semibold text-sm hover:bg-[#1a1f26] transition-colors cursor-pointer"
            >
              Enter Live Console
              <ArrowRight className="w-4 h-4 text-[#FFB400]" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 border-b border-[#0B0D10]/20">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[#0B0D10] text-[#FFB400] font-mono-telemetry text-xs tracking-wider uppercase">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1FD187]" />
              Road Safety Hackathon · Tamil Nadu
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] text-[#0B0D10]">
              The 60-Minute Chain.
              <span className="block text-[#1F242D] mt-1">
                No rider left waiting.
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-[#1F242D] max-w-2xl leading-relaxed">
              <strong>VexoraPulse</strong> is an autonomous two-wheeler crash detection,
              4G/SMS alert cascade, severity-matched trauma routing, and privacy-preserving
              black-box system engineered for Tamil Nadu&apos;s high-risk corridors.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onEnterConsole(false)}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#0B0D10] text-[#F4F1EA] font-display font-bold text-base shadow-lg hover:bg-[#1a1f26] transition-transform active:scale-[0.99] cursor-pointer"
              >
                Enter Live Console
                <ArrowRight className="w-5 h-5 text-[#FFB400]" />
              </button>
              <button
                type="button"
                onClick={() => onEnterConsole(true)}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-md border-2 border-[#0B0D10] bg-[#FFB400] text-[#0B0D10] font-display font-bold text-base hover:bg-[#ffc333] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Run 90s Autoplay Demo
              </button>
            </div>
          </div>

          {/* Interactive 15s Run Crash Hero */}
          <div className="lg:col-span-5">
            <RunCrashHero />
          </div>
        </div>
      </section>

      {/* Scroll-driven 60-Minute Chain Story (Lazy Loaded on scroll) */}
      <section
        ref={timelineTriggerRef}
        className="max-w-6xl mx-auto px-4 sm:px-6 py-16 min-h-[820px]"
      >
        {showTimeline ? (
          <Suspense
            fallback={
              <div className="h-[600px] rounded-xl border-2 border-[#0B0D10]/15 bg-white/60 animate-pulse" />
            }
          >
            <ChainTimelineSection activeIndex={activeIndex} onEnterConsole={onEnterConsole} />
          </Suspense>
        ) : (
          <div className="h-[600px] rounded-xl border-2 border-[#0B0D10]/15 bg-white/40 flex items-center justify-center font-mono-telemetry text-xs text-[#0B0D10]/75">
            Scroll to explore The 60-Minute Chain...
          </div>
        )}
      </section>
    </div>
  );
};
