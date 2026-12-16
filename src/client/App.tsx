import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import type { StudentSession } from '../shared/types.ts';
import { fetchCourseDataset } from './core/apiClient.ts';
import { getSession, loginMockStudent, logoutMockStudent } from './core/authStore.ts';
import { useAppRoute } from './core/router.ts';
import { notify } from './core/toast.ts';
import { LoginPage } from './features/auth/LoginPage.tsx';
import { DkmhPage } from './features/dkmh/DkmhPage.tsx';
import { getTotalCredits, indexDataset, loadPersistedState } from './features/dkmh/dkmhStore.ts';
import { useDkmhSnapshot } from './features/dkmh/useDkmh.ts';
import { HomePage } from './features/home/HomePage.tsx';

function AppShell() {
  const [session, setSession] = useState<StudentSession | null>(() => getSession());
  const [route, go] = useAppRoute(session);
  const snapshot = useDkmhSnapshot();

  const [datasetMeta, setDatasetMeta] = useState<{ totalCourses: number; totalGroups: number } | null>(null);
  const [loadingDataset, setLoadingDataset] = useState(false);
  const [datasetError, setDatasetError] = useState(false);

  useEffect(() => {
    loadPersistedState();
  }, []);

  useEffect(() => {
    if (!session || datasetMeta || loadingDataset || datasetError) return;
    setLoadingDataset(true);
    fetchCourseDataset()
      .then(data => {
        setDatasetMeta(indexDataset(data));
      })
      .catch(() => {
        setDatasetError(true);
        notify('error', 'Không tải được dữ liệu môn học hk262_d2_courses.json.');
      })
      .finally(() => setLoadingDataset(false));
  }, [session, datasetMeta, loadingDataset, datasetError]);

  function handleLogin(studentId: string): void {
    const next = loginMockStudent(studentId);
    setSession(next);
    go('home');
  }

  function handleLogout(): void {
    logoutMockStudent();
    setSession(null);
    go('login');
  }

  if (route === 'login' || !session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (route === 'dkmh') {
    return (
      <DkmhPage
        session={session}
        datasetMeta={datasetMeta}
        loading={loadingDataset}
        loadError={datasetError}
        onNavigate={go}
      />
    );
  }

  return (
    <HomePage
      session={session}
      regCount={snapshot.registrations.length}
      totalCredits={getTotalCredits(snapshot.registrations, snapshot.courseById)}
      onLogout={handleLogout}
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
