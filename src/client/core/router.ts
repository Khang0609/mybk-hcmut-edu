import { useCallback, useEffect, useState } from 'react';
import type { StudentSession } from '../../shared/types.ts';

export type AppRoute = 'login' | 'home' | 'dkmh';

function parseHashRoute(session: StudentSession | null): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'login' || hash === 'home' || hash === 'dkmh') {
    return hash;
  }
  return session ? 'home' : 'login';
}

export function resolveGuardedRoute(session: StudentSession | null): AppRoute {
  const raw = parseHashRoute(session);
  if (!session && raw !== 'login') return 'login';
  if (session && raw === 'login') return 'home';
  return raw;
}

export function navigate(route: AppRoute): void {
  const target = `#/${route}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function useAppRoute(session: StudentSession | null): [AppRoute, (route: AppRoute) => void] {
  const [route, setRoute] = useState<AppRoute>(() => resolveGuardedRoute(session));

  const syncRoute = useCallback(() => {
    const next = resolveGuardedRoute(session);
    const target = `#/${next}`;
    if (window.location.hash !== target) {
      window.location.hash = target;
    }
    setRoute(next);
  }, [session]);

  useEffect(() => {
    syncRoute();
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, [syncRoute]);

  const go = useCallback((target: AppRoute) => {
    navigate(target);
  }, []);

  return [route, go];
}
