import { Suspense, lazy, useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import type { AuthenticatedUser } from './features/auth/AuthPage';
import type { UserRole } from './features/auth/roles';

const ConsoleShell = lazy(() => import('./components/ConsoleShell'));
const PublicBystanderPage = lazy(() => import('./components/PublicBystanderPage'));
const AuthPage = lazy(() => import('./features/auth/AuthPage'));

type AppView = 'landing' | 'auth' | 'console';

export function App() {
  const [isSosRoute, setIsSosRoute] = useState(
    () => typeof window !== 'undefined' && window.location.pathname === '/sos',
  );
  const [appView, setAppView] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/console') {
      return 'auth';
    }
    return 'landing';
  });
  const [startDemoOnMount, setStartDemoOnMount] = useState(false);
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [isJudgeDemo, setIsJudgeDemo] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState<{
    id: string;
    email: string;
  } | null>(null);

  // Lazy-load Supabase client only when needed (keeps Landing Page bundle tiny & Lighthouse 90+)
  useEffect(() => {
    if (appView === 'landing' && typeof window !== 'undefined' && window.location.pathname !== '/console') {
      return;
    }
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void import('./features/auth/supabaseClient').then(async ({ isSupabaseConfigured, supabase }) => {
      if (!active || !isSupabaseConfigured || !supabase) return;

      const loadSessionProfile = async (userId: string, email: string) => {
        const { data: prof } = await supabase
          .from('profiles')
          .select('full_name, role')
          .eq('id', userId)
          .maybeSingle();

        if (!active) return;

        if (prof?.role) {
          const role = prof.role as UserRole;
          const name = prof.full_name || 'Operator';
          setAuthUser({ id: userId, email, fullName: name, role });
          setNeedsOnboarding(null);
          const { useVexoraStore } = await import('./store/useVexoraStore');
          useVexoraStore.getState().setUserSession(role, name);
          if (typeof window !== 'undefined' && window.location.pathname === '/console') {
            setAppView('console');
          }
        } else {
          setNeedsOnboarding({ id: userId, email });
        }
      };

      const { data } = await supabase.auth.getSession();
      const sessionUser = data.session?.user;
      if (sessionUser) {
        void loadSessionProfile(sessionUser.id, sessionUser.email ?? '');
      }

      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
          setAuthUser(null);
          setIsJudgeDemo(false);
          setNeedsOnboarding(null);
        } else if (session?.user && event === 'SIGNED_IN') {
          void loadSessionProfile(session.user.id, session.user.email ?? '');
        }
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [appView]);

  const handleEnterConsole = async (startDemo = false) => {
    if (startDemo) {
      setIsJudgeDemo(true);
      const { useVexoraStore } = await import('./store/useVexoraStore');
      useVexoraStore.getState().setUserSession('judge', 'Judge (Demo)');
      setStartDemoOnMount(true);
      setAppView('console');
      return;
    }

    if (authUser || isJudgeDemo) {
      setStartDemoOnMount(false);
      setAppView('console');
      return;
    }

    setAppView('auth');
  };

  const handleAuthenticated = async (user: AuthenticatedUser) => {
    setAuthUser(user);
    setIsJudgeDemo(false);
    setNeedsOnboarding(null);
    const { useVexoraStore } = await import('./store/useVexoraStore');
    useVexoraStore.getState().setUserSession(user.role, user.fullName);
    setStartDemoOnMount(false);
    setAppView('console');
  };

  const handleContinueAsJudge = async () => {
    setIsJudgeDemo(true);
    setAuthUser(null);
    const { useVexoraStore } = await import('./store/useVexoraStore');
    useVexoraStore.getState().setUserSession('judge', 'Judge (Demo)');
    setStartDemoOnMount(false);
    setAppView('console');
  };

  const handleSignOut = async () => {
    const { supabase } = await import('./features/auth/supabaseClient');
    if (supabase && authUser) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    setIsJudgeDemo(false);
    setNeedsOnboarding(null);
    setAppView('auth');
  };

  if (isSosRoute) {
    return (
      <Suspense
        fallback={
          <div className="h-screen w-screen flex items-center justify-center bg-[#0B0D10] font-mono-telemetry text-xs text-[#FFB400]">
            Loading Bystander SOS...
          </div>
        }
      >
        <PublicBystanderPage
          onBackToApp={() => {
            if (typeof window !== 'undefined') {
              window.history.pushState({}, '', '/');
            }
            setIsSosRoute(false);
          }}
        />
      </Suspense>
    );
  }

  if (appView === 'landing') {
    return <LandingPage onEnterConsole={(d) => void handleEnterConsole(d)} />;
  }

  if (appView === 'auth' || (!authUser && !isJudgeDemo)) {
    return (
      <Suspense
        fallback={
          <div className="h-screen w-screen flex items-center justify-center bg-[#0B0D10] font-mono-telemetry text-xs text-[#FFB400]">
            Loading VexoraPulse Sign In...
          </div>
        }
      >
        <AuthPage
          initialStep={needsOnboarding ? 'profile' : 'email'}
          initialUserId={needsOnboarding?.id}
          initialEmail={needsOnboarding?.email}
          onAuthenticated={(u) => void handleAuthenticated(u)}
          onContinueAsJudge={() => void handleContinueAsJudge()}
          onBackToLanding={() => setAppView('landing')}
        />
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center bg-[#0B0D10] font-mono-telemetry text-xs text-[#FFB400]">
          Initializing VexoraPulse Ops Console...
        </div>
      }
    >
      <ConsoleShell
        startDemoOnMount={startDemoOnMount}
        onExitToLanding={() => setAppView('landing')}
        onSignOut={() => void handleSignOut()}
      />
    </Suspense>
  );
}

export default App;
