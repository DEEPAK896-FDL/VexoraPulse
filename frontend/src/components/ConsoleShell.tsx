import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { useVexoraStore } from '../store/useVexoraStore';

const TopBar = lazy(() =>
  import('./TopBar').then((m) => ({ default: m.TopBar })),
);
const ChainStrip = lazy(() =>
  import('./ChainStrip').then((m) => ({ default: m.ChainStrip })),
);
const MapView = lazy(() =>
  import('./MapView').then((m) => ({ default: m.MapView })),
);
const RightSidebar = lazy(() =>
  import('./RightSidebar').then((m) => ({ default: m.RightSidebar })),
);

interface ConsoleShellProps {
  startDemoOnMount: boolean;
  onExitToLanding: () => void;
  onSignOut: () => void;
}

export const ConsoleShell: React.FC<ConsoleShellProps> = ({
  startDemoOnMount,
  onExitToLanding,
  onSignOut,
}) => {
  const { view, enterConsole, tickSecond } = useVexoraStore();
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    enterConsole(startDemoOnMount);
  }, [enterConsole, startDemoOnMount]);

  useEffect(() => {
    if (view === 'console') {
      hasEnteredRef.current = true;
    } else if (hasEnteredRef.current && view === 'landing') {
      onExitToLanding();
    }
  }, [view, onExitToLanding]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      tickSecond();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickSecond]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0D10] text-[#F4F1EA] overflow-hidden">
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center bg-[#0B0D10] font-mono-telemetry text-xs text-[#FFB400]">
            Initializing VexoraPulse Ops Console...
          </div>
        }
      >
        <TopBar onSignOut={onSignOut} />
        <ChainStrip />
        <main className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative">
          <MapView />
          <RightSidebar />
        </main>
      </Suspense>
    </div>
  );
};

export default ConsoleShell;
