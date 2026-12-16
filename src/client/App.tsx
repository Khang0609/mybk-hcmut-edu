import { lazy, Suspense, useState } from 'react';
import { Toaster } from 'sonner';
import type { StudentSession } from '../shared/types.ts';
import { getSession, loginMockStudent, logoutMockStudent } from './core/authStore.ts';
import { resetPortalStore } from './core/portalStore.ts';
import { useAppRoute } from './core/router.ts';
import { LoginPage } from './features/auth/LoginPage.tsx';
import { getTotalCredits, resetDkmhStore } from './features/dkmh/dkmhStore.ts';
import { useDkmhSnapshot } from './features/dkmh/useDkmh.ts';
import { HomePage } from './features/home/HomePage.tsx';

const DkmhPage = lazy(() => import('./features/dkmh/DkmhPage.tsx').then(m => ({ default: m.DkmhPage })));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage.tsx').then(m => ({ default: m.ProfilePage })));
const SchedulePage = lazy(() => import('./features/schedule/SchedulePage.tsx').then(m => ({ default: m.SchedulePage })));
const GradesPage = lazy(() => import('./features/grades/GradesPage.tsx').then(m => ({ default: m.GradesPage })));
const TuitionPage = lazy(() => import('./features/tuition/TuitionPage.tsx').then(m => ({ default: m.TuitionPage })));
const ServicesPage = lazy(() => import('./features/services/ServicesPage.tsx').then(m => ({ default: m.ServicesPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6 text-sm text-slate-500">
      Đang tải phân hệ...
    </div>
  );
}

function AppShell() {
  const [session, setSession] = useState<StudentSession | null>(() => getSession());
  const [route, go] = useAppRoute(session);
  const snapshot = useDkmhSnapshot(session?.studentId);

  if (route === 'login' || !session) {
    return (
      <LoginPage
        onLogin={id => {
          resetPortalStore();
          resetDkmhStore();
          setSession(loginMockStudent(id));
          go('home');
        }}
      />
    );
  }

  if (route === 'home') {
    return (
      <HomePage
        session={session}
        regCount={snapshot.registrations.length}
        totalCredits={getTotalCredits(snapshot.registrations, snapshot.courseById)}
        onLogout={() => {
          logoutMockStudent();
          resetPortalStore();
          resetDkmhStore();
          setSession(null);
          go('login');
        }}
        onNavigate={go}
      />
    );
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      {route === 'dkmh' ? <DkmhPage session={session} onNavigate={go} /> : null}
      {route === 'profile' ? <ProfilePage session={session} onNavigate={go} /> : null}
      {route === 'schedule' ? <SchedulePage session={session} onNavigate={go} /> : null}
      {route === 'grades' ? <GradesPage session={session} onNavigate={go} /> : null}
      {route === 'tuition' ? <TuitionPage session={session} onNavigate={go} /> : null}
      {route === 'services' ? <ServicesPage session={session} onNavigate={go} /> : null}
    </Suspense>
  );
}

export function App() {
  return (
    <>
      <AppShell />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}
