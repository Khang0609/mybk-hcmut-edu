import { useState } from 'react';
import { Toaster } from 'sonner';
import type { StudentSession } from '../shared/types.ts';
import { fetchCourseDataset } from './core/apiClient.ts';
import { getSession, loginMockStudent, logoutMockStudent } from './core/authStore.ts';
import { useAppRoute } from './core/router.ts';
import { notify } from './core/toast.ts';
import { LoginPage } from './features/auth/LoginPage.tsx';
import { DkmhPage } from './features/dkmh/DkmhPage.tsx';
import { getTotalCredits, indexDataset } from './features/dkmh/dkmhStore.ts';
import { useDkmhSnapshot } from './features/dkmh/useDkmh.ts';
import { GradesPage } from './features/grades/GradesPage.tsx';
import { HomePage } from './features/home/HomePage.tsx';
import { ProfilePage } from './features/profile/ProfilePage.tsx';
import { SchedulePage } from './features/schedule/SchedulePage.tsx';
import { ServicesPage } from './features/services/ServicesPage.tsx';
import { TuitionPage } from './features/tuition/TuitionPage.tsx';

let datasetMetaCache: { totalCourses: number; totalGroups: number } | null = null;
let datasetPromise: Promise<{ totalCourses: number; totalGroups: number }> | null = null;

function ensureDatasetLoaded(
  onLoaded: (meta: { totalCourses: number; totalGroups: number }) => void,
  onError: () => void
): void {
  if (datasetMetaCache) {
    onLoaded(datasetMetaCache);
    return;
  }
  if (!datasetPromise) {
    datasetPromise = fetchCourseDataset().then(data => {
      datasetMetaCache = indexDataset(data);
      return datasetMetaCache;
    });
  }
  datasetPromise.then(onLoaded).catch(() => {
    onError();
    notify('error', 'Không tải được dữ liệu môn học hk262_d2_courses.json.');
  });
}

function AppShell() {
  const [session, setSession] = useState<StudentSession | null>(() => {
    const existing = getSession();
    if (existing) {
      ensureDatasetLoaded(
        meta => setDatasetMeta(meta),
        () => setDatasetError(true)
      );
    }
    return existing;
  });
  const [route, go] = useAppRoute(session);
  const snapshot = useDkmhSnapshot();
  const [datasetMeta, setDatasetMeta] = useState<{ totalCourses: number; totalGroups: number } | null>(() => datasetMetaCache);
  const [datasetError, setDatasetError] = useState(false);

  if (route === 'login' || !session) {
    return (
      <LoginPage
        onLogin={id => {
          setSession(loginMockStudent(id));
          ensureDatasetLoaded(setDatasetMeta, () => setDatasetError(true));
          go('home');
        }}
      />
    );
  }

  if (route === 'dkmh') {
    return <DkmhPage session={session} datasetMeta={datasetMeta} loading={!datasetMeta && !datasetError} loadError={datasetError} onNavigate={go} />;
  }
  if (route === 'profile') return <ProfilePage session={session} onNavigate={go} />;
  if (route === 'schedule') return <SchedulePage session={session} onNavigate={go} />;
  if (route === 'grades') return <GradesPage session={session} onNavigate={go} />;
  if (route === 'tuition') return <TuitionPage session={session} onNavigate={go} />;
  if (route === 'services') return <ServicesPage session={session} onNavigate={go} />;

  return (
    <HomePage
      session={session}
      regCount={snapshot.registrations.length}
      totalCredits={getTotalCredits(snapshot.registrations, snapshot.courseById)}
      onLogout={() => {
        logoutMockStudent();
        setSession(null);
        go('login');
      }}
      onNavigate={go}
    />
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
