import { useState } from 'react';
import type { GroupId, RegistrationRecord, StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import type { AppRoute } from '../../core/router.ts';
import { useDkmhSnapshot } from '../dkmh/useDkmh.ts';
import { parseDay, parsePeriods, type GroupLookupEntry } from '../dkmh/schedule.ts';

interface ExamItem {
  courseCode: string;
  courseName: string;
  groupCode: string;
  examType: 'Giữa kỳ' | 'Cuối kỳ';
  examDate: string;
  startTime: string;
  durationMin: number;
  room: string;
}

const SAMPLE_EXAMS: ExamItem[] = [
  { courseCode: 'CO2007', courseName: 'Kiến trúc Máy tính', groupCode: 'CC01_CC01', examType: 'Giữa kỳ', examDate: '2026-04-05', startTime: '08:00', durationMin: 60, room: 'H6-302 (CS2)' },
  { courseCode: 'CO2003', courseName: 'Cấu trúc Dữ liệu và Giải thuật', groupCode: 'L01_L01', examType: 'Giữa kỳ', examDate: '2026-04-08', startTime: '13:30', durationMin: 60, room: 'B4-201 (CS1)' },
  { courseCode: 'MT1005', courseName: 'Giải tích 2', groupCode: 'L02_L02', examType: 'Cuối kỳ', examDate: '2026-06-12', startTime: '07:30', durationMin: 90, room: 'H1-405 (CS2)' },
  { courseCode: 'CO2007', courseName: 'Kiến trúc Máy tính', groupCode: 'CC01_CC01', examType: 'Cuối kỳ', examDate: '2026-06-18', startTime: '09:30', durationMin: 90, room: 'H6-201 (CS2)' }
];

const DAYS = [2, 3, 4, 5, 6, 7] as const;

export function SchedulePage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const snapshot = useDkmhSnapshot();
  const [tab, setTab] = useState<'timetable' | 'exams'>('timetable');
  const [examFilter, setExamFilter] = useState<'ALL' | 'Giữa kỳ' | 'Cuối kỳ'>('ALL');

  const filteredExams = SAMPLE_EXAMS.filter(ex => examFilter === 'ALL' || ex.examType === examFilter);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Thời khóa biểu & Lịch thi" subtitle="Lịch học theo tuần từ DKMH & lịch thi học kỳ" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${tab === 'timetable' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              onClick={() => setTab('timetable')}
            >
              <i className="fa fa-calendar mr-1.5" /> Thời khóa biểu ({snapshot.registrations.length} môn)
            </button>
            <button
              type="button"
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${tab === 'exams' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              onClick={() => setTab('exams')}
            >
              <i className="fa fa-clock-o mr-1.5" /> Lịch thi ({SAMPLE_EXAMS.length})
            </button>
          </div>
          {tab === 'timetable' ? (
            <button
              type="button"
              className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              onClick={() => onNavigate('dkmh')}
            >
              <i className="fa fa-edit mr-1" /> Điều chỉnh ở ĐKMH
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
        <button
          type="button"
          className="mt-3 cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          onClick={onGoDkmh}
        >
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
            {DAYS.map(d => (
              <th key={d} className="border border-slate-200 px-2.5 py-2">Thứ {d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 16 }, (_, idx) => {
            const p = idx + 1;
            return (
              <tr key={p}>
                <td className="border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">Tiết {p}</td>
                {DAYS.map(d => {
                  const items = grid.get(`${p}:${d}`) ?? [];
                  return (
                    <td key={d} className="border border-slate-200 p-1 align-top">
                      {items.map((it, i) => (
                        <div key={i} className="mb-1 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-900 last:mb-0">
                          <strong>{it.maMH}</strong> ({it.nhomLop})<br />
                          <span className="text-slate-500">{it.phong} {it.cs ? `• ${it.cs}` : ''}</span>
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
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
  exams: readonly ExamItem[];
  filter: 'ALL' | 'Giữa kỳ' | 'Cuối kỳ';
  onFilterChange: (v: 'ALL' | 'Giữa kỳ' | 'Cuối kỳ') => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Lịch thi học kỳ HK262</h2>
        <div className="flex gap-1.5 text-xs">
          {(['ALL', 'Giữa kỳ', 'Cuối kỳ'] as const).map(opt => (
            <button
              key={opt}
              type="button"
              className={`cursor-pointer rounded-md px-2.5 py-1 font-medium ${filter === opt ? 'bg-blue-700 text-white' : 'border border-slate-300 bg-white text-slate-600'}`}
              onClick={() => onFilterChange(opt)}
            >
              {opt === 'ALL' ? 'Tất cả' : opt}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5">Mã MH</th><th className="px-3 py-2.5">Tên môn học</th><th className="px-3 py-2.5">Nhóm</th>
              <th className="px-3 py-2.5">Kỳ thi</th><th className="px-3 py-2.5">Ngày thi</th><th className="px-3 py-2.5">Giờ &amp; Thời lượng</th><th className="px-3 py-2.5">Phòng thi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {exams.map(ex => (
              <tr key={`${ex.courseCode}-${ex.examType}`}>
                <td className="px-3 py-2.5 font-semibold text-slate-900">{ex.courseCode}</td>
                <td className="px-3 py-2.5">{ex.courseName}</td>
                <td className="px-3 py-2.5">{ex.groupCode}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded px-2 py-0.5 font-semibold ${ex.examType === 'Cuối kỳ' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                    {ex.examType}
                  </span>
                </td>
                <td className="px-3 py-2.5 font-mono">{ex.examDate}</td>
                <td className="px-3 py-2.5">{ex.startTime} ({ex.durationMin} phút)</td>
                <td className="px-3 py-2.5 font-medium">{ex.room}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
