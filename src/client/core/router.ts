import { useCallback, useSyncExternalStore } from 'react';
import type { StudentSession } from '../../shared/types.ts';

export type AppRoute =
  | 'login'
  | 'home'
  | 'dkmh'
  | 'profile'
  | 'schedule'
  | 'grades'
  | 'tuition'
  | 'services';

const VALID_ROUTES = new Set<AppRoute>([
  'login',
  'home',
  'dkmh',
  'profile',
  'schedule',
  'grades',
  'tuition',
  'services'
]);

function parseHashRoute(session: StudentSession | null): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  if (VALID_ROUTES.has(hash)) return hash;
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

function subscribeHash(listener: () => void): () => void {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export function useAppRoute(session: StudentSession | null): [AppRoute, (route: AppRoute) => void] {
  const rawHash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => ''
  );
  void rawHash;
  const route = resolveGuardedRoute(session);
  const go = useCallback((target: AppRoute) => {
    navigate(target);
  }, []);
  return [route, go];
}
