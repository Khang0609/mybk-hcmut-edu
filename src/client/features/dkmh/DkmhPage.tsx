import { useState } from 'react';
import type { GroupId, KetquaId, StudentSession } from '../../../shared/types.ts';
import { IconArrowLeft, IconGrid, IconRefresh, IconUserCircle } from '../../core/Icons.tsx';
import type { AppRoute } from '../../core/router.ts';
import { notify } from '../../core/toast.ts';
import { CourseSearchPanel } from './CourseSearchPanel.tsx';
import { HistoryModal, SwitchGroupModal, TimetableModal } from './DkmhModals.tsx';
import { SemesterSection, SummarySection, type DkmhSectionId } from './DkmhSections.tsx';
import {
  PAGE_SIZE,
  cancelRegistration,
  confirmRegistrations,
  registerGroup,
  resetDemoState,
  switchGroup
} from './dkmhStore.ts';
import { DkmhLeftSidebar, RegistrationSlip } from './RegistrationSlip.tsx';
import { useDkmhCatalog, useDkmhSnapshot } from './useDkmh.ts';

type ActiveModal =
  | { type: 'none' }
  | { type: 'switch'; ketquaId: KetquaId }
  | { type: 'history' }
  | { type: 'timetable' };

interface DkmhPageProps {
  session: StudentSession;
  onNavigate: (route: AppRoute) => void;
}

export function DkmhPage({ session, onNavigate }: DkmhPageProps) {
  const snapshot = useDkmhSnapshot(session.studentId);
  const [section, setSection] = useState<DkmhSectionId>('semesters');
  const [conflictGuard, setConflictGuard] = useState(true);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });

  async function handleRegister(nlmhId: GroupId): Promise<void> {
    const res = await registerGroup(session.studentId, nlmhId, conflictGuard);
    if (!res.ok) return notify('error', res.message);
    notify('success', `Đăng ký thành công ${res.data.maMH} - ${res.data.nhomLop}.`);
  }

  async function handleSwitch(ketquaId: KetquaId, nlmhId: GroupId): Promise<void> {
    const res = await switchGroup(session.studentId, ketquaId, nlmhId, conflictGuard);
    if (!res.ok) return notify('error', res.message);
    setModal({ type: 'none' });
    notify('success', `Đã đổi nhóm ${res.data.maMH} sang ${res.data.nhomLop}.`);
  }

  async function handleCancel(ketquaId: KetquaId, maMH: string): Promise<void> {
    if (!window.confirm(`Bạn chắc chắn muốn hủy đăng ký ${maMH}?`)) return;
    const res = await cancelRegistration(session.studentId, ketquaId);
    if (!res.ok) return notify('error', res.message);
    notify('success', `Đã hủy đăng ký ${res.data.maMH || maMH}!`);
  }

  async function handleConfirm(): Promise<void> {
    const res = await confirmRegistrations(session.studentId);
    if (!res.ok) return notify('warning', res.message);
    notify('success', 'Kết quả đăng ký đã được xác nhận!');
  }

  async function handleReset(): Promise<void> {
    if (!window.confirm('Đặt lại toàn bộ kết quả đăng ký thử và lịch sử thao tác?')) return;
    const res = await resetDemoState(session.studentId);
    if (!res.ok) return notify('error', res.message);
    notify('success', 'Đã đặt lại dữ liệu đăng ký thử.');
  }

  return (
    <>
      <div className="min-h-screen bg-slate-100">
        <DkmhHeader session={session} onHome={() => onNavigate('home')} onReset={handleReset} />
        <section className="mx-auto max-w-7xl p-4 sm:p-5">
          {section === 'semesters' ? <SemesterSection onSelectSemester={() => setSection('summary')} /> : null}
          {section === 'summary' ? (
            <SummarySection registrations={snapshot.registrations} groupById={snapshot.groupById} courseById={snapshot.courseById} confirmed={snapshot.confirmed} onShowSemesters={() => setSection('semesters')} onShowWorkspace={() => setSection('workspace')} />
          ) : null}
          {section === 'workspace' ? (
            <DkmhWorkspace conflictGuard={conflictGuard} onConflictGuardChange={setConflictGuard} onBackToSummary={() => setSection('summary')} onOpenModal={setModal} onRegister={handleRegister} onCancel={handleCancel} onConfirm={handleConfirm} />
          ) : null}
        </section>
      </div>
      <DkmhActiveModal modal={modal} onSwitch={handleSwitch} onClose={() => setModal({ type: 'none' })} />
    </>
  );
}

function buildCatalogViewProps(catalog: ReturnType<typeof useDkmhSnapshot>['catalog'], fallbackPage: number) {
  return {
    courses: catalog?.courses ?? [],
    total: catalog?.total ?? 0,
    totalPages: catalog?.totalPages ?? 1,
    currentPage: catalog?.page ?? fallbackPage,
    pageSize: catalog?.pageSize ?? PAGE_SIZE
  };
}

function DkmhWorkspace({
  conflictGuard,
  onConflictGuardChange,
  onBackToSummary,
  onOpenModal,
  onRegister,
  onCancel,
  onConfirm
}: {
  conflictGuard: boolean;
  onConflictGuardChange: (v: boolean) => void;
  onBackToSummary: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onRegister: (nlmhId: GroupId) => void;
  onCancel: (ketquaId: KetquaId, maMH: string) => void;
  onConfirm: () => void;
}) {
  const snapshot = useDkmhSnapshot();
  const [appliedQuery, setAppliedQuery] = useState('');
  const [availOnly, setAvailOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useDkmhCatalog({ q: appliedQuery, availOnly, page: currentPage });
  const catalog = snapshot.catalog;
  const viewProps = buildCatalogViewProps(catalog, currentPage);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-700 px-4 py-3 text-white">
        <h3 className="text-sm font-semibold">
          (HK262_D2) Đăng ký bổ sung - Hiệu chỉnh môn học học kỳ 2/2025-2026
        </h3>
        <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25" onClick={onBackToSummary}>
          <IconArrowLeft className="size-3.5" /> Quay lại bảng kết quả
        </button>
      </div>
      <div className="grid grid-cols-1 gap-4 bg-slate-50 p-4 lg:grid-cols-[260px_1fr]">
        <DkmhLeftSidebar totalCourses={catalog?.totalCourses ?? null} totalGroups={catalog?.totalGroups ?? null} onOpenTimetable={() => onOpenModal({ type: 'timetable' })} onOpenHistory={() => onOpenModal({ type: 'history' })} onConfirm={onConfirm} />
        <div className="min-w-0 space-y-4">
          <CourseSearchPanel
            {...viewProps}
            registrations={snapshot.registrations}
            loading={snapshot.catalogLoading}
            loadError={Boolean(snapshot.catalogError)}
            availOnly={availOnly}
            conflictGuard={conflictGuard}
            onApplySearch={q => { setAppliedQuery(q); setCurrentPage(1); }}
            onAvailChange={v => { setAvailOnly(v); setCurrentPage(1); }}
            onPageChange={setCurrentPage}
            onConflictGuardChange={onConflictGuardChange}
            onRegisterGroup={onRegister}
          />
          <RegistrationSlip registrations={snapshot.registrations} groupById={snapshot.groupById} courseById={snapshot.courseById} confirmed={snapshot.confirmed} onOpenSwitch={ketquaId => onOpenModal({ type: 'switch', ketquaId })} onCancel={onCancel} />
        </div>
      </div>
    </div>
  );
}

function DkmhActiveModal({
  modal,
  onSwitch,
  onClose
}: {
  modal: ActiveModal;
  onSwitch: (ketquaId: KetquaId, nlmhId: GroupId) => void;
  onClose: () => void;
}) {
  const snapshot = useDkmhSnapshot();
  if (modal.type === 'switch') {
    return <SwitchGroupModal ketquaId={modal.ketquaId} registrations={snapshot.registrations} courseById={snapshot.courseById} onSwitch={onSwitch} onClose={onClose} />;
  }
  if (modal.type === 'history') return <HistoryModal history={snapshot.history} onClose={onClose} />;
  if (modal.type === 'timetable') {
    return <TimetableModal registrations={snapshot.registrations} groupById={snapshot.groupById} onClose={onClose} />;
  }
  return null;
}

function DkmhHeader({ session, onHome, onReset }: { session: StudentSession; onHome: () => void; onReset: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-blue-800 px-4 py-2.5 text-white shadow-sm sm:px-6">
      <div className="flex items-center gap-3">
        <a href="#/home" className="text-base font-bold tracking-tight text-white no-underline" onClick={e => { e.preventDefault(); onHome(); }}>
          MyBK DKMH
        </a>
        <span className="hidden rounded-full bg-white/15 px-2.5 py-0.5 text-xs sm:inline-block">
          Cổng Đăng Ký Môn Học (HK262_D2)
        </span>
      </div>
      <div className="flex items-center gap-2.5 text-xs">
        <span className="hidden items-center gap-1 text-blue-100 md:inline-flex">
          <IconUserCircle className="size-3.5" /> {session.fullName} ({session.studentId})
        </span>
        <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 font-medium text-white hover:bg-white/25" onClick={onHome}>
          <IconGrid className="size-3.5" /> Trang chủ
        </button>
        <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-slate-900 hover:bg-amber-300" onClick={onReset} title="Đặt lại toàn bộ dữ liệu đăng ký thử">
          <IconRefresh className="size-3.5" /> Đặt lại
        </button>
      </div>
    </header>
  );
}
