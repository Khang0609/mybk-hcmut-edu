import { Fragment, useState } from 'react';
import type { CurriculumEntryDto, GradeEntryDto, StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import { usePortalData } from '../../core/portalStore.ts';
import type { AppRoute } from '../../core/router.ts';

export function GradesPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const { grades } = usePortalData(session.studentId);
  const [tab, setTab] = useState<'grades' | 'curriculum'>('grades');
  const [semesterFilter, setSemesterFilter] = useState('ALL');

  const enrollments = grades?.enrollments ?? [];
  const curriculum = grades?.curriculum ?? [];
  const visibleGrades = enrollments.filter(e => semesterFilter === 'ALL' || e.semesterCode === semesterFilter);

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Kết quả học tập" subtitle="Xem điểm các môn đã học và số môn còn lại" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <SummaryKpis
          gpa4={grades?.gpa4 ?? 3.3}
          avg10={grades?.avg10 ?? 7.94}
          earned={grades?.earnedCredits ?? 39}
          required={grades?.requiredCredits ?? 119}
        />
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button type="button" className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'grades' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('grades')}>
            <i className="fa fa-graduation-cap mr-1.5" /> Bảng điểm học kỳ
          </button>
          <button type="button" className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold ${tab === 'curriculum' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setTab('curriculum')}>
            <i className="fa fa-sitemap mr-1.5" /> Môn học theo chương trình
          </button>
        </div>

        {tab === 'grades' ? (
          <GradesTable grades={visibleGrades} semesterFilter={semesterFilter} onSemesterChange={setSemesterFilter} />
        ) : (
          <CurriculumTable items={curriculum} />
        )}
      </main>
    </div>
  );
}

function SummaryKpis({ gpa4, avg10, earned, required }: { gpa4: number; avg10: number; earned: number; required: number }) {
  const pct = Math.min(100, Math.round((earned / required) * 100));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Điểm TBTL hệ 4</div>
        <div className="mt-1 text-2xl font-bold text-blue-700">{gpa4.toFixed(2)} / 4.00</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Điểm TBTL hệ 10</div>
        <div className="mt-1 text-2xl font-bold text-slate-900">{avg10.toFixed(2)} / 10</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Số tín chỉ tích lũy</span>
          <span className="font-semibold text-emerald-700">{earned} / {required} TC ({pct}%)</span>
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
  semesterFilter,
  onSemesterChange
}: {
  grades: readonly GradeEntryDto[];
  semesterFilter: string;
  onSemesterChange: (v: string) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Bảng điểm môn học</h2>
        <select className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700" value={semesterFilter} onChange={e => onSemesterChange(e.target.value)}>
          <option value="ALL">Tất cả học kỳ (22 môn)</option>
          <option value="20252">HK2 2025-2026 (10 môn)</option>
          <option value="20251">HK1 2025-2026 (7 môn)</option>
          <option value="20250">Chuyển điểm / Miễn điểm (5 môn)</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="whitespace-nowrap px-3 py-2.5">HK</th><th className="whitespace-nowrap px-3 py-2.5">Mã MH</th><th className="px-3 py-2.5">Tên môn học</th>
              <th className="whitespace-nowrap px-3 py-2.5">TC</th><th className="whitespace-nowrap px-3 py-2.5">Quá trình</th><th className="whitespace-nowrap px-3 py-2.5">Cuối kỳ</th>
              <th className="whitespace-nowrap px-3 py-2.5">Điểm chữ</th><th className="whitespace-nowrap px-3 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {grades.map((g, i) => (
              <tr key={`${g.semesterCode}-${g.courseCode}-${i}`}>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-500">{g.semesterCode === '20250' ? 'Miễn' : g.semesterCode}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-900">{g.courseCode}</td>
                <td className="px-3 py-2.5">{g.courseName}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{g.credits}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono">{g.processScore !== null ? g.processScore.toFixed(1) : '--'}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono">{g.finalScore !== null ? g.finalScore.toFixed(1) : '--'}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-blue-700">{g.letterGrade}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span className="whitespace-nowrap rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">{g.passed ? 'Đạt' : 'Chưa đạt'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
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
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="w-8 px-2.5 py-2.5" />
              <th className="px-3 py-2.5">Nhóm môn học</th>
              <th className="whitespace-nowrap px-3 py-2.5">Tín chỉ yêu cầu</th>
              <th className="whitespace-nowrap px-3 py-2.5">Loại</th>
              <th className="whitespace-nowrap px-3 py-2.5">HK khuyến nghị</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map(it => {
              const isOpen = expanded.has(it.courseCode);
              const courses = it.courses ?? [];
              return (
                <Fragment key={it.courseCode}>
                  <tr className="cursor-pointer transition hover:bg-blue-50/50" onClick={() => toggleBlock(it.courseCode)}>
                    <td className="px-2.5 py-2.5 text-slate-400">
                      <i className={`fa ${isOpen ? 'fa-angle-down' : 'fa-angle-right'}`} />
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{it.knowledgeBlock}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{it.credits} TC</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{it.mandatory ? 'Bắt buộc' : 'Tự chọn'}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">HK{it.recommendedSem}</td>
                  </tr>
                  {isOpen ? (
                    <tr className="bg-slate-50/80">
                      <td colSpan={5} className="px-6 py-3">
                        {courses.length === 0 ? (
                          <p className="text-slate-500">Nhóm môn tự chọn tự do (chọn từ các môn ngoài khối bắt buộc).</p>
                        ) : (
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
                        )}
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
