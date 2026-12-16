import { useState } from 'react';
import type { ExamScheduleDto, GroupId, RegistrationRecord, StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { usePortalData } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';
import { parseDay, parsePeriods, type GroupLookupEntry } from '../dkmh/schedule.ts';
import { useDkmhSnapshot } from '../dkmh/useDkmh.ts';

const DAYS = [2, 3, 4, 5, 6, 7] as const;

export function SchedulePage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const snapshot = useDkmhSnapshot();
  const { exams } = usePortalData(session.studentId);
  const [tab, setTab] = useState<'timetable' | 'exams'>('timetable');
  const [examFilter, setExamFilter] = useState<'ALL' | 'Giữa kỳ' | 'Cuối kỳ'>('ALL');

  const examList = exams ?? [];
  const filteredExams = examList.filter(ex => examFilter === 'ALL' || ex.examType === examFilter);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Thời khóa biểu & Lịch thi" subtitle="Xem lịch học theo tuần và ngày thi" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button type="button" className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'timetable' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('timetable')}>
              <i className="fa fa-calendar mr-1.5" /> Thời khóa biểu ({snapshot.registrations.length} môn)
            </button>
            <button type="button" className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'exams' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('exams')}>
              <i className="fa fa-clock-o mr-1.5" /> Lịch thi ({examList.length})
            </button>
          </div>
          {tab === 'timetable' ? (
            <button type="button" className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100" onClick={() => onNavigate('dkmh')}>
              <i className="fa fa-edit mr-1" /> Đổi lịch ở Đăng ký môn học
            </button>
          ) : null}
        </div>

        {tab === 'timetable' ? (
          <WeeklyTimetable registrations={snapshot.registrations} groupById={snapshot.groupById} onGoDkmh={() => onNavigate('dkmh')} />
        ) : (
          <ExamScheduleTable exams={filteredExams} filter={examFilter} onFilterChange={setExamFilter} />
        )}
      </main>
    </div>
  );
}

function WeeklyTimetable({
  registrations,
  groupById,
  onGoDkmh
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  onGoDkmh: () => void;
}) {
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
  const grid = buildGrid(registrations, groupById);
  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <table className="w-full min-w-[720px] border-collapse text-left text-xs">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="w-16 border border-slate-200 px-2.5 py-2">Tiết</th>
            {DAYS.map(d => <th key={d} className="border border-slate-200 px-2.5 py-2">Thứ {d}</th>)}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 16 }, (_, idx) => (
            <TimetableRow key={idx + 1} period={idx + 1} grid={grid} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

function formatCampus(cs: string): string {
  if (!cs) return '';
  return /^\d+$/.test(cs) ? `CS${cs}` : cs;
}

function formatDateVi(iso: string): string {
  const m = iso.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function TimetableRow({ period, grid }: { period: number; grid: Map<string, Array<{ maMH: string; nhomLop: string; phong: string; cs: string }>> }) {
  return (
    <tr>
      <td className="border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">Tiết {period}</td>
      {DAYS.map(d => {
        const items = grid.get(`${period}:${d}`) ?? [];
        return (
          <td key={d} className="border border-slate-200 p-1 align-top">
            {items.map((it, i) => (
              <div key={i} className="mb-1 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-900 last:mb-0">
                <strong>{it.maMH}</strong> ({it.nhomLop})<br />
                <span className="text-slate-500">{it.phong}{it.cs ? ` • ${formatCampus(it.cs)}` : ''}</span>
              </div>
            ))}
          </td>
        );
      })}
    </tr>
  );
}

function buildGrid(
  registrations: readonly RegistrationRecord[],
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>
): Map<string, Array<{ maMH: string; nhomLop: string; phong: string; cs: string }>> {
  const grid = new Map<string, Array<{ maMH: string; nhomLop: string; phong: string; cs: string }>>();
  for (const reg of registrations) {
    const entry = groupById.get(reg.nlmhId);
    if (!entry) continue;
    for (const s of entry.group.schedules) {
      const day = parseDay(s.thu);
      if (!day || !DAYS.includes(day as (typeof DAYS)[number])) continue;
      for (const p of parsePeriods(s.tiet)) {
        const key = `${p}:${day}`;
        const list = grid.get(key) ?? [];
        list.push({ maMH: entry.course.maMH, nhomLop: entry.group.nhomLop, phong: s.phong, cs: s.cs });
        grid.set(key, list);
      }
    }
  }
  return grid;
}

function ExamScheduleTable({
  exams,
  filter,
  onFilterChange
}: {
  exams: readonly ExamScheduleDto[];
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
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="whitespace-nowrap px-3 py-2.5">HK</th><th className="whitespace-nowrap px-3 py-2.5">Mã MH</th><th className="px-3 py-2.5">Tên môn học</th>
              <th className="whitespace-nowrap px-3 py-2.5">Loại thi</th><th className="whitespace-nowrap px-3 py-2.5">Ngày thi</th><th className="whitespace-nowrap px-3 py-2.5">Giờ &amp; Thời lượng</th><th className="whitespace-nowrap px-3 py-2.5">Phòng thi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {exams.map(ex => (
              <tr key={ex.examId}>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-500">{ex.semesterCode}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-900">{ex.courseCode}</td>
                <td className="px-3 py-2.5">{ex.courseName}</td>
                <td className="whitespace-nowrap px-3 py-2.5"><span className={`whitespace-nowrap rounded px-2 py-0.5 font-semibold ${ex.examType === 'Cuối kỳ' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{ex.examType}</span></td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono">{formatDateVi(ex.examDate)}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{ex.startTime} ({ex.durationMin} phút)</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-medium">{ex.room}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
