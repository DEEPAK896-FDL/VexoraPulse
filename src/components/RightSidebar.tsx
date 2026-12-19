import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GripHorizontal,
  HardDrive,
  Hospital,
  QrCode,
  Radio,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useVexoraStore } from '../store/useVexoraStore';
import { ROLE_META } from '../features/auth/roles';
import { BrandIcon } from './BrandLogo';

const DecisionLabTab = lazy(() =>
  import('../features/DecisionLabTab').then((m) => ({ default: m.DecisionLabTab })),
);
const BlackBoxTab = lazy(() =>
  import('../features/BlackBoxTab').then((m) => ({ default: m.BlackBoxTab })),
);
const AlertCascadeTab = lazy(() =>
  import('../features/AlertCascadeTab').then((m) => ({ default: m.AlertCascadeTab })),
);
const TriageTab = lazy(() =>
  import('../features/TriageTab').then((m) => ({ default: m.TriageTab })),
);
const DispatchTab = lazy(() =>
  import('../features/DispatchTab').then((m) => ({ default: m.DispatchTab })),
);
const BystanderQRTab = lazy(() =>
  import('../features/BystanderQRTab').then((m) => ({ default: m.BystanderQRTab })),
);
const AnalyticsTab = lazy(() =>
  import('../features/AnalyticsTab').then((m) => ({ default: m.AnalyticsTab })),
);
const ImpactTab = lazy(() =>
  import('../features/ImpactTab').then((m) => ({ default: m.ImpactTab })),
);

export const SIDEBAR_TABS = [
  { id: 1, short: 'Decision', title: 'Decision Lab', icon: Cpu },
  { id: 2, short: 'BlackBox', title: 'Black-Box Replay', icon: HardDrive },
  { id: 3, short: 'Cascade', title: 'Alert Cascade', icon: Radio },
  { id: 4, short: 'Triage', title: 'Triage & ER Match', icon: Hospital },
  { id: 5, short: 'Dispatch', title: 'Ambulance Dispatch', icon: Truck },
  { id: 6, short: 'QR SOS', title: 'Bystander QR SOS', icon: QrCode },
  { id: 7, short: 'Analytics', title: 'Protection Analytics', icon: BarChart3 },
  { id: 8, short: 'Impact', title: 'Impact & Business', icon: TrendingUp },
];

type SheetSnap = 'peek' | 'half' | 'full';

export const RightSidebar: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const {
    sidebarOpen,
    sidebarWidth,
    activeTab,
    userRole,
    toggleSidebar,
    setSidebarWidth,
    setActiveTab,
  } = useVexoraStore();

  const visibleTabs = SIDEBAR_TABS.filter((t) =>
    ROLE_META[userRole].allowedTabs.includes(t.id),
  );

  const draggingRef = useRef(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 768,
  );
  const [mobileSnap, setMobileSnap] = useState<SheetSnap>('half');
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keyboard shortcuts: 1-8 switch tabs, [ toggles sidebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        ((target.tagName === 'INPUT' &&
          !['range', 'checkbox', 'radio', 'button', 'submit'].includes(
            (target as HTMLInputElement).type,
          )) ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (isTextInput) {
        return;
      }

      if (e.key === '[') {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key >= '1' && e.key <= '8') {
        e.preventDefault();
        setActiveTab(Number(e.key));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar, setActiveTab]);

  // Desktop resizable drag handle
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const newWidth = window.innerWidth - e.clientX - 48;
      setSidebarWidth(newWidth);
    };
    const onMouseUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [setSidebarWidth]);

  const activeMeta = visibleTabs.find((t) => t.id === activeTab) ?? visibleTabs[0] ?? SIDEBAR_TABS[0];

  const renderTabContent = () => {
    switch (activeTab) {
      case 1:
        return <DecisionLabTab />;
      case 2:
        return <BlackBoxTab />;
      case 3:
        return <AlertCascadeTab />;
      case 4:
        return <TriageTab />;
      case 5:
        return <DispatchTab />;
      case 6:
        return <BystanderQRTab />;
      case 7:
        return <AnalyticsTab />;
      case 8:
        return <ImpactTab />;
      default:
        return <DecisionLabTab />;
    }
  };

  const cycleMobileSnap = () => {
    setMobileSnap((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'));
  };

  const mobileHeight =
    mobileSnap === 'peek' ? '82px' : mobileSnap === 'half' ? '46vh' : '80vh';

  if (!isDesktop) {
    return (
      <aside
        aria-label="VexoraPulse Mobile Operations Sheet"
        style={{ height: mobileHeight }}
        className="relative z-20 flex flex-col bg-[#0F1318] text-[#F4F1EA] border-t-2 border-[#FFB400]/60 shrink-0 transition-[height] duration-200"
      >
        <div
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartYRef.current === null) return;
            const dy = (e.changedTouches[0]?.clientY ?? touchStartYRef.current) - touchStartYRef.current;
            touchStartYRef.current = null;
            if (dy < -30) {
              setMobileSnap((s) => (s === 'peek' ? 'half' : 'full'));
            } else if (dy > 30) {
              setMobileSnap((s) => (s === 'full' ? 'half' : 'peek'));
            }
          }}
          className="px-3 pt-1.5 pb-2 border-b border-white/10 bg-[#0B0D10] shrink-0"
        >
          <button
            type="button"
            onClick={cycleMobileSnap}
            aria-label={`Bottom sheet size: ${mobileSnap}. Tap to cycle peek, half, full`}
            className="w-full flex flex-col items-center gap-1 cursor-pointer"
          >
            <GripHorizontal className="w-5 h-3.5 text-white/50" />
            <div className="w-full flex items-center justify-between text-xs">
              <span className="font-display font-bold text-[#F4F1EA]">
                {activeMeta.id}/8 · {activeMeta.title}
              </span>
              <span className="font-mono-telemetry text-[10px] text-[#FFB400] uppercase">
                {mobileSnap} (tap)
              </span>
            </div>
          </button>

          {/* Horizontal Tab Strip */}
          <div className="flex items-center gap-1 overflow-x-auto pt-2 no-scrollbar">
            {visibleTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (mobileSnap === 'peek') setMobileSnap('half');
                  }}
                  className={`shrink-0 px-2 py-1 rounded text-[11px] font-mono-telemetry font-semibold border cursor-pointer ${
                    isActive
                      ? 'bg-[#FFB400] text-[#0B0D10] border-[#FFB400]'
                      : 'bg-white/5 text-white/75 border-white/15'
                  }`}
                >
                  {tab.id}. {tab.short}
                </button>
              );
            })}
          </div>
        </div>

        {mobileSnap !== 'peek' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <Suspense
              fallback={
                <div className="h-48 rounded-lg bg-white/5 animate-pulse border border-white/10" />
              }
            >
              {renderTabContent()}
            </Suspense>
          </div>
        )}
      </aside>
    );
  }

  return (
      <aside
        aria-label="VexoraPulse Operations Sidebar"
        className="flex relative z-20 h-full bg-[#0B0D10] text-[#F4F1EA] border-l border-white/15 shrink-0"
      >
        {sidebarOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            onMouseDown={() => {
              draggingRef.current = true;
              document.body.style.cursor = 'col-resize';
            }}
            className="w-1.5 h-full cursor-col-resize hover:bg-[#FFB400]/60 transition-colors bg-transparent"
            title="Drag to resize sidebar"
          />
        )}

        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.div
              key="sidebar-panel"
              initial={prefersReducedMotion ? false : { width: 0, opacity: 0 }}
              animate={{ width: sidebarWidth, opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { width: 0, opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
              style={{ maxWidth: 'calc(100vw - 52px)' }}
              className="flex flex-col h-full overflow-hidden border-r border-white/10 bg-[#0F1318]"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-telemetry text-[11px] px-1.5 py-0.5 rounded bg-[#FFB400] text-[#0B0D10] font-bold">
                    {activeMeta.id}/8
                  </span>
                  <h2 className="font-display font-bold text-base truncate">{activeMeta.title}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="hidden lg:inline font-mono-telemetry text-[10px] text-white/50">
                    Keys 1–8 · [
                  </span>
                  <button
                    type="button"
                    onClick={toggleSidebar}
                    aria-label="Collapse sidebar"
                    className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <Suspense
                  fallback={
                    <div className="h-64 rounded-lg bg-white/5 animate-pulse border border-white/10" />
                  }
                >
                  {renderTabContent()}
                </Suspense>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <nav
          aria-label="Sidebar Tabs"
          className="w-12 flex flex-col items-center py-2.5 gap-1.5 bg-[#0B0D10] shrink-0"
        >
          <button
            type="button"
            onClick={toggleSidebar}
            title={sidebarOpen ? 'Collapse sidebar ([)' : 'Expand sidebar ([)'}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            className="w-9 h-9 rounded-md flex items-center justify-center hover:bg-white/10 text-[#FFB400] transition-colors cursor-pointer mb-1"
          >
            {sidebarOpen ? <BrandIcon size={24} /> : <ChevronLeft className="w-5 h-5" />}
          </button>

          <div className="w-6 h-px bg-white/15 mb-1" />

          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = sidebarOpen && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                title={`${tab.id}. ${tab.title}`}
                aria-label={`${tab.id}. ${tab.title}`}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FFB400] text-[#0B0D10]'
                    : 'text-white/65 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="sr-only">{tab.title}</span>
              </button>
            );
          })}

          <div className="mt-auto pt-2 flex flex-col items-center gap-1 text-white/40">
            <Activity className="w-3.5 h-3.5 text-[#1FD187]" />
          </div>
        </nav>
      </aside>
  );
};
