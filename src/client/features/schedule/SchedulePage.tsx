import { useMemo, useState } from 'react';
import type { GroupLookupEntry } from '../../../shared/schedule.ts';
import type { ExamScheduleDto, GroupId, RegistrationRecord, StudentSession } from '../../../shared/types.ts';
import { IconCalendar, IconClock, IconEdit } from '../../core/Icons.tsx';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { usePortalSlice } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';
import { formatDateVi } from '../../core/utils.ts';
import { TimetableGrid } from '../dkmh/TimetableGrid.tsx';
import { useDkmhSnapshot } from '../dkmh/useDkmh.ts';

export function SchedulePage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const snapshot = useDkmhSnapshot(session.studentId);
  const { data: exams, loading } = usePortalSlice('exams', session.studentId);
  const [tab, setTab] = useState<'timetable' | 'exams'>('timetable');
  const [examFilter, setExamFilter] = useState<'ALL' | 'Giữa kỳ' | 'Cuối kỳ'>('ALL');

  const examList = useMemo(() => exams ?? [], [exams]);
  const filteredExams = useMemo(
    () => examList.filter(ex => examFilter === 'ALL' || ex.examType === examFilter),
    [examList, examFilter]
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Thời khóa biểu & Lịch thi" subtitle="Xem lịch học theo tuần và ngày thi" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button type="button" className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'timetable' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('timetable')}>
              <IconCalendar className="size-3.5" /> Thời khóa biểu ({snapshot.registrations.length} môn)
            </button>
            <button type="button" className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'exams' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('exams')}>
              <IconClock className="size-3.5" /> Lịch thi ({examList.length})
            </button>
          </div>
          {tab === 'timetable' ? (
            <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100" onClick={() => onNavigate('dkmh')}>
              <IconEdit className="size-3.5" /> Đổi lịch ở Đăng ký môn học
            </button>
          ) : null}
        </div>

        {tab === 'timetable' ? (
          <WeeklyTimetable registrations={snapshot.registrations} groupById={snapshot.groupById} loading={snapshot.stateLoading} onGoDkmh={() => onNavigate('dkmh')} />
        ) : (
          <ExamScheduleTable exams={filteredExams} loading={loading} filter={examFilter} onFilterChange={setExamFilter} />
        )}
      </main>
    </div>
  );
}

function WeeklyTimetable({
  registrations,
  groupById,
  loading,
  onGoDkmh
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  loading: boolean;
  onGoDkmh: () => void;
}) {
  if (loading && registrations.length === 0) {
    return <section className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">Đang tải thời khóa biểu...</section>;
  }
  if (registrations.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <p className="text-sm text-slate-600">Bạn chưa đăng ký môn học nào trong HK262_D2.</p>
        <button type="button" className="mt-3 cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800" onClick={onGoDkmh}>
          Mở cổng Đăng ký môn học
        </button>
      </section>
    );
  }
  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <TimetableGrid registrations={registrations} groupById={groupById} showCampus />
    </section>
  );
}

function ExamTableBody({ exams, loading }: { exams: readonly ExamScheduleDto[]; loading: boolean }) {
  if (loading && exams.length === 0) {
    return <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Đang tải lịch thi...</td></tr>;
  }
  if (exams.length === 0) {
    return <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Không có lịch thi phù hợp.</td></tr>;
  }
  return (
    <>
      {exams.map(ex => (
        <tr key={ex.examId}>
          <td className="px-3 py-2.5 font-mono whitespace-nowrap text-slate-500">{ex.semesterCode}</td>
          <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-slate-900">{ex.courseCode}</td>
          <td className="px-3 py-2.5">{ex.courseName}</td>
          <td className="px-3 py-2.5 whitespace-nowrap">
            <span className={`rounded px-2 py-0.5 font-semibold whitespace-nowrap ${ex.examType === 'Cuối kỳ' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{ex.examType}</span>
          </td>
          <td className="px-3 py-2.5 font-mono whitespace-nowrap">{formatDateVi(ex.examDate)}</td>
          <td className="px-3 py-2.5 whitespace-nowrap">{ex.startTime} ({ex.durationMin} phút)</td>
          <td className="px-3 py-2.5 font-medium whitespace-nowrap">{ex.room}</td>
        </tr>
      ))}
    </>
  );
}

function ExamScheduleTable({
  exams,
  loading,
  filter,
  onFilterChange
}: {
  exams: readonly ExamScheduleDto[];
  loading: boolean;
  filter: 'ALL' | 'Giữa kỳ' | 'Cuối kỳ';
  onFilterChange: (v: 'ALL' | 'Giữa kỳ' | 'Cuối kỳ') => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Lịch kiểm tra - Thi học kỳ</h2>
        <div className="flex gap-1.5 text-xs">
          {(['ALL', 'Giữa kỳ', 'Cuối kỳ'] as const).map(opt => (
            <button key={opt} type="button" className={`cursor-pointer rounded-md px-2.5 py-1 font-medium ${filter === opt ? 'bg-blue-700 text-white' : 'border border-slate-300 bg-white text-slate-600'}`} onClick={() => onFilterChange(opt)}>
              {opt === 'ALL' ? 'Tất cả' : opt}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-170 border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">HK</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Mã MH</th>
              <th className="px-3 py-2.5">Tên môn học</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Loại thi</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Ngày thi</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Giờ &amp; Thời lượng</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Phòng thi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <ExamTableBody exams={exams} loading={loading} />
          </tbody>
        </table>
      </div>
    </section>
  );
}
