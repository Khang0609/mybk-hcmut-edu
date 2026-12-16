import { useState } from 'react';
import type { CourseId, GroupId, KetquaId, RegisterResult, StudentSession } from '../../../shared/types.ts';
import type { AppRoute } from '../../core/router.ts';
import { useToast, type ToastTone } from '../../core/toastStore.tsx';
import { CourseSearchPanel } from './CourseSearchPanel.tsx';
import { HistoryModal, SwitchGroupModal, TimetableModal } from './DkmhModals.tsx';
import { SemesterSection, SummarySection, type DkmhSectionId } from './DkmhSections.tsx';
import {
  MAX_CREDITS,
  cancelRegistration,
  confirmRegistrations,
  registerGroup,
  resetDemoState,
  switchGroup
} from './dkmhStore.ts';
import { DkmhLeftSidebar, RegistrationSlip } from './RegistrationSlip.tsx';
import { useDkmhSnapshot } from './useDkmh.ts';

type ActiveModal =
  | { type: 'none' }
  | { type: 'switch'; ketquaId: KetquaId }
  | { type: 'history' }
  | { type: 'timetable' };

interface DkmhPageProps {
  session: StudentSession;
  datasetMeta: { totalCourses: number; totalGroups: number } | null;
  loading: boolean;
  loadError: boolean;
  onNavigate: (route: AppRoute) => void;
}

function showFailureToast(
  notify: (tone: ToastTone, text: string, highlight?: string) => void,
  res: Extract<RegisterResult, { ok: false }>
): void {
  if (res.reason === 'DUPLICATE_COURSE') {
    notify('error', 'đã được đăng ký. Hãy dùng chức năng "Đổi nhóm" nếu muốn đổi.', `Môn ${res.course.maMH}`);
  } else if (res.reason === 'MAX_CREDITS') {
    notify('error', `Không thể đăng ký: vượt quá giới hạn ${MAX_CREDITS} tín chỉ (hiện có ${res.currentCredits} TC).`);
  } else if (res.reason === 'FULL') {
    notify('error', `đã đủ sĩ số (${res.group.siSoToiDa}/${res.group.siSoToiDa}).`, `Nhóm lớp ${res.group.nhomLop}`);
  } else if (res.reason === 'CONFLICT') {
    const c = res.conflict;
    notify('error', `vào ${c.slot.thu}.`, `Trùng lịch học với môn ${c.conflictCourse.maMH} (${c.conflictGroup.nhomLop})`);
  }
}

export function DkmhPage({ session, datasetMeta, loading, loadError, onNavigate }: DkmhPageProps) {
  const snapshot = useDkmhSnapshot();
  const { notify } = useToast();
  const [section, setSection] = useState<DkmhSectionId>('semesters');
  const [conflictGuard, setConflictGuard] = useState(true);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });

  function handleRegister(nlmhId: GroupId, monHocId: CourseId): void {
    const res = registerGroup(nlmhId, monHocId, conflictGuard);
    if (!res.ok) return showFailureToast(notify, res);
    notify('success', `Đăng ký thành công ${res.course.maMH} - ${res.group.nhomLop}.`);
  }

  function handleSwitch(ketquaId: KetquaId, nlmhId: GroupId): void {
    const res = switchGroup(ketquaId, nlmhId, conflictGuard);
    if (!res.ok) return showFailureToast(notify, res);
    setModal({ type: 'none' });
    notify('success', `Đã đổi nhóm ${res.course.maMH} sang ${res.group.nhomLop}.`);
  }

  function handleCancel(ketquaId: KetquaId, maMH: string): void {
    if (!window.confirm(`Bạn chắc chắn muốn hủy đăng ký ${maMH}?`)) return;
    if (cancelRegistration(ketquaId)) notify('success', `Đã hủy đăng ký ${maMH}!`);
  }

  function handleConfirm(): void {
    if (!confirmRegistrations()) {
      notify('warning', 'Bạn chưa đăng ký môn học nào để xác nhận.');
      return;
    }
    notify('success', 'Kết quả đăng ký đã được xác nhận!');
  }

  function handleReset(): void {
    if (!window.confirm('Đặt lại toàn bộ kết quả đăng ký thử và lịch sử thao tác?')) return;
    resetDemoState();
    notify('success', 'Đã đặt lại dữ liệu đăng ký thử.');
  }

  return (
    <>
      <div className="wrapper">
        <DkmhHeader session={session} onHome={() => onNavigate('home')} onReset={handleReset} />
        <section id="content" className="content">
          {section === 'semesters' ? <SemesterSection onSelectSemester={() => setSection('summary')} /> : null}
          {section === 'summary' ? (
            <SummarySection registrations={snapshot.registrations} groupById={snapshot.groupById} courseById={snapshot.courseById} confirmed={snapshot.confirmed} onShowSemesters={() => setSection('semesters')} onShowWorkspace={() => setSection('workspace')} />
          ) : null}
          {section === 'workspace' ? (
            <DkmhWorkspace datasetMeta={datasetMeta} loading={loading} loadError={loadError} conflictGuard={conflictGuard} onConflictGuardChange={setConflictGuard} onBackToSummary={() => setSection('summary')} onOpenModal={setModal} onRegister={handleRegister} onCancel={handleCancel} onConfirm={handleConfirm} />
          ) : null}
        </section>
      </div>
      <DkmhActiveModal modal={modal} onSwitch={handleSwitch} onClose={() => setModal({ type: 'none' })} />
    </>
  );
}

function DkmhWorkspace({
  datasetMeta,
  loading,
  loadError,
  conflictGuard,
  onConflictGuardChange,
  onBackToSummary,
  onOpenModal,
  onRegister,
  onCancel,
  onConfirm
}: {
  datasetMeta: { totalCourses: number; totalGroups: number } | null;
  loading: boolean;
  loadError: boolean;
  conflictGuard: boolean;
  onConflictGuardChange: (v: boolean) => void;
  onBackToSummary: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onRegister: (nlmhId: GroupId, monHocId: CourseId) => void;
  onCancel: (ketquaId: KetquaId, maMH: string) => void;
  onConfirm: () => void;
}) {
  const snapshot = useDkmhSnapshot();
  return (
    <div id="div-DangKyMonHoc" className="box box-primary box-solid view-section">
      <div className="box-header with-border">
        <h3 className="box-title">
          <span className="text-lime"><i className="fa fa-hand-o-right" /></span>{' '}
          (HK262_D2) Đăng ký bổ sung - Hiệu chỉnh môn học học kỳ 2/2025-2026
        </h3>
        <div className="box-tools">
          <button type="button" className="btn btn-xs btn-default" onClick={onBackToSummary}>
            <i className="fa fa-arrow-left" /> Quay lại bảng kết quả
          </button>
        </div>
      </div>
      <div className="box-body">
        <div className="dkmh-grid">
          <DkmhLeftSidebar
            totalCourses={datasetMeta?.totalCourses ?? null}
            totalGroups={datasetMeta?.totalGroups ?? null}
            onOpenTimetable={() => onOpenModal({ type: 'timetable' })}
            onOpenHistory={() => onOpenModal({ type: 'history' })}
            onConfirm={onConfirm}
          />
          <div className="dkmh-right">
            <CourseSearchPanel courses={snapshot.dataset?.courses ?? []} registrations={snapshot.registrations} loading={loading} loadError={loadError} conflictGuard={conflictGuard} onConflictGuardChange={onConflictGuardChange} onRegisterGroup={onRegister} />
            <RegistrationSlip registrations={snapshot.registrations} groupById={snapshot.groupById} courseById={snapshot.courseById} confirmed={snapshot.confirmed} onOpenSwitch={ketquaId => onOpenModal({ type: 'switch', ketquaId })} onCancel={onCancel} />
          </div>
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
    return (
      <SwitchGroupModal
        ketquaId={modal.ketquaId}
        registrations={snapshot.registrations}
        courseById={snapshot.courseById}
        onSwitch={onSwitch}
        onClose={onClose}
      />
    );
  }
  if (modal.type === 'history') return <HistoryModal history={snapshot.history} onClose={onClose} />;
  if (modal.type === 'timetable') {
    return <TimetableModal registrations={snapshot.registrations} groupById={snapshot.groupById} onClose={onClose} />;
  }
  return null;
}

function DkmhHeader({
  session,
  onHome,
  onReset
}: {
  session: StudentSession;
  onHome: () => void;
  onReset: () => void;
}) {
  return (
    <header className="main-header">
      <a href="#/home" className="logo" onClick={e => { e.preventDefault(); onHome(); }}>
        <span className="logo-mini"><b>BK</b></span>
        <span className="logo-lg"><b>MyBK</b> DKMH</span>
      </a>
      <nav className="navbar">
        <div className="navbar-left">
          <span className="portal-badge"><i className="fa fa-graduation-cap" /> Cổng Đăng Ký Môn Học (HK262_D2)</span>
        </div>
        <div className="navbar-right">
          <span className="student-info">
            <i className="fa fa-user-circle" /> {session.fullName} ({session.studentId})
          </span>
          <button type="button" className="btn btn-sm btn-default" onClick={onHome}>
            <i className="fa fa-th-large" /> Trang chủ
          </button>
          <button type="button" className="btn btn-sm btn-warning" onClick={onReset} title="Đặt lại toàn bộ dữ liệu đăng ký thử">
            <i className="fa fa-refresh" /> Đặt lại
          </button>
        </div>
      </nav>
    </header>
  );
}
