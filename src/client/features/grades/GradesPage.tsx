import { Fragment, useMemo, useState } from 'react';
import type { CurriculumCourseDto, CurriculumEntryDto, GradeEntryDto, StudentSession } from '../../../shared/types.ts';
import { IconChevronDown, IconChevronRight, IconGraduationCap, IconSitemap } from '../../core/Icons.tsx';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { usePortalSlice } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';

function formatSemesterLabel(code: string): string {
  if (code === '20250') return 'Chuyển điểm / Miễn điểm';
  if (code.length === 5) {
    const year = Number(code.slice(0, 4));
    const hk = code.slice(4);
    return `HK${hk} ${year}-${year + 1}`;
  }
  return code;
}

export function GradesPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const { data: grades, loading } = usePortalSlice('grades', session.studentId);
  const [tab, setTab] = useState<'grades' | 'curriculum'>('grades');
  const [semesterFilter, setSemesterFilter] = useState('ALL');

  const enrollments = useMemo(() => grades?.enrollments ?? [], [grades]);
  const curriculum = useMemo(() => grades?.curriculum ?? [], [grades]);
  const visibleGrades = useMemo(
    () => enrollments.filter(e => semesterFilter === 'ALL' || e.semesterCode === semesterFilter),
    [enrollments, semesterFilter]
  );

  const semesterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of enrollments) counts.set(e.semesterCode, (counts.get(e.semesterCode) ?? 0) + 1);
    return Array.from(counts.entries());
  }, [enrollments]);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Kết quả học tập" subtitle="Xem điểm các môn đã học và số môn còn lại" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <SummaryKpis grades={grades} loading={loading} />
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button type="button" className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'grades' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('grades')}>
            <IconGraduationCap className="size-3.5" /> Bảng điểm học kỳ
          </button>
          <button type="button" className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'curriculum' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('curriculum')}>
            <IconSitemap className="size-3.5" /> Môn học theo chương trình
          </button>
        </div>

        {tab === 'grades' ? (
          <GradesTable grades={visibleGrades} totalCount={enrollments.length} semesterOptions={semesterOptions} semesterFilter={semesterFilter} onSemesterChange={setSemesterFilter} />
        ) : (
          <CurriculumTable items={curriculum} />
        )}
      </main>
    </div>
  );
}

function SummaryKpis({ grades, loading }: { grades: { gpa4: number; avg10: number; earnedCredits: number; requiredCredits: number } | null; loading: boolean }) {
  const waiting = loading && !grades;
  const { gpa4, avg10, earnedCredits, requiredCredits } = grades ?? { gpa4: 0, avg10: 0, earnedCredits: 0, requiredCredits: 0 };
  const pct = requiredCredits > 0 ? Math.min(100, Math.round((earnedCredits / requiredCredits) * 100)) : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Điểm TBTL hệ 4</div>
        <div className="mt-1 text-2xl font-bold text-blue-700">{waiting ? '...' : `${gpa4.toFixed(2)} / 4.00`}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Điểm TBTL hệ 10</div>
        <div className="mt-1 text-2xl font-bold text-slate-900">{waiting ? '...' : `${avg10.toFixed(2)} / 10`}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Số tín chỉ tích lũy</span>
          <span className="font-semibold text-emerald-700">{earnedCredits} / {requiredCredits} TC ({pct}%)</span>
        </div>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

function GradesTable({
  grades,
  totalCount,
  semesterOptions,
  semesterFilter,
  onSemesterChange
}: {
  grades: readonly GradeEntryDto[];
  totalCount: number;
  semesterOptions: Array<[string, number]>;
  semesterFilter: string;
  onSemesterChange: (v: string) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Bảng điểm môn học</h2>
        <select className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700" value={semesterFilter} onChange={e => onSemesterChange(e.target.value)}>
          <option value="ALL">Tất cả học kỳ ({totalCount} môn)</option>
          {semesterOptions.map(([code, count]) => (
            <option key={code} value={code}>{formatSemesterLabel(code)} ({count} môn)</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-170 border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">HK</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Mã MH</th>
              <th className="px-3 py-2.5">Tên môn học</th>
              <th className="px-3 py-2.5 whitespace-nowrap">TC</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Quá trình</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Cuối kỳ</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Điểm chữ</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {grades.map((g, i) => (
              <tr key={`${g.semesterCode}-${g.courseCode}-${i}`}>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap text-slate-500">{g.semesterCode === '20250' ? 'Miễn' : g.semesterCode}</td>
                <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-slate-900">{g.courseCode}</td>
                <td className="px-3 py-2.5">{g.courseName}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{g.credits}</td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap">{g.processScore !== null ? g.processScore.toFixed(1) : '--'}</td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap">{g.finalScore !== null ? g.finalScore.toFixed(1) : '--'}</td>
                <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-blue-700">{g.letterGrade}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold whitespace-nowrap text-emerald-700">{g.passed ? 'Đạt' : 'Chưa đạt'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CurriculumCoursesSubTable({ courses }: { courses: readonly CurriculumCourseDto[] }) {
  if (courses.length === 0) {
    return <p className="text-slate-500">Nhóm môn tự chọn tự do (chọn từ các môn ngoài khối bắt buộc).</p>;
  }
  return (
    <table className="w-full border-collapse rounded-lg border border-slate-200 bg-white text-left text-xs">
      <thead className="border-b border-slate-200 bg-slate-100 text-slate-600">
        <tr>
          <th className="px-2.5 py-1.5">Mã MH</th>
          <th className="px-2.5 py-1.5">Tên môn học</th>
          <th className="px-2.5 py-1.5">Số TC</th>
          <th className="px-2.5 py-1.5">Điểm</th>
          <th className="px-2.5 py-1.5">Trạng thái</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {courses.map(c => (
          <tr key={c.code}>
            <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-900">{c.code}</td>
            <td className="px-2.5 py-1.5">{c.name}</td>
            <td className="px-2.5 py-1.5">{c.credits}</td>
            <td className="px-2.5 py-1.5 font-mono">{c.score} ({c.letter})</td>
            <td className="px-2.5 py-1.5">
              <span className={`rounded px-2 py-0.5 font-semibold ${c.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {c.passed ? 'Đã đạt' : 'Chưa học'}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CurriculumTable({ items }: { items: readonly CurriculumEntryDto[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  function toggleBlock(code: string): void {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Các nhóm môn học theo chương trình (bấm vào từng dòng để xem môn cụ thể)</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-150 border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="w-8 p-2.5" />
              <th className="px-3 py-2.5">Nhóm môn học</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Tín chỉ yêu cầu</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Loại</th>
              <th className="px-3 py-2.5 whitespace-nowrap">HK khuyến nghị</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map(it => {
              const isOpen = expanded.has(it.courseCode);
              return (
                <Fragment key={it.courseCode}>
                  <tr className="cursor-pointer transition hover:bg-blue-50/50" onClick={() => toggleBlock(it.courseCode)}>
                    <td className="p-2.5 text-slate-400">
                      {isOpen ? <IconChevronDown className="size-3.5" /> : <IconChevronRight className="size-3.5" />}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{it.knowledgeBlock}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{it.credits} TC</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{it.mandatory ? 'Bắt buộc' : 'Tự chọn'}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">HK{it.recommendedSem}</td>
                  </tr>
                  {isOpen ? (
                    <tr className="bg-slate-50/80">
                      <td colSpan={5} className="px-6 py-3">
                        <CurriculumCoursesSubTable courses={it.courses ?? []} />
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
