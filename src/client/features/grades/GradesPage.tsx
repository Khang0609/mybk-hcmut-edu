import { useState } from 'react';
import type { StudentSession } from '../../../shared/types.ts';
import { PortalHeader } from '../../core/PortalHeader.tsx';
import type { AppRoute } from '../../core/router.ts';

interface EnrollmentGrade {
  semester: string;
  code: string;
  name: string;
  credits: number;
  processScore: number;
  finalScore: number;
  total10: number;
  letter: string;
  gpa4: number;
  passed: boolean;
}

interface CurriculumItem {
  code: string;
  name: string;
  credits: number;
  block: string;
  mandatory: boolean;
  recommendedSem: number;
  completed: boolean;
}

const ENROLLMENTS: EnrollmentGrade[] = [
  { semester: 'HK251', code: 'MT1003', name: 'Giải tích 1', credits: 4, processScore: 8.5, finalScore: 8.0, total10: 8.2, letter: 'B+', gpa4: 3.5, passed: true },
  { semester: 'HK251', code: 'CO1005', name: 'Nhập môn Điện toán', credits: 3, processScore: 9.0, finalScore: 8.5, total10: 8.7, letter: 'A', gpa4: 4.0, passed: true },
  { semester: 'HK252', code: 'CO1027', name: 'Kỹ thuật Lập trình', credits: 3, processScore: 8.8, finalScore: 9.0, total10: 8.9, letter: 'A', gpa4: 4.0, passed: true },
  { semester: 'HK252', code: 'MT1007', name: 'Đại số Tuyến tính', credits: 3, processScore: 7.5, finalScore: 7.5, total10: 7.5, letter: 'B', gpa4: 3.0, passed: true },
  { semester: 'HK261', code: 'CO2003', name: 'Cấu trúc Dữ liệu và Giải thuật', credits: 4, processScore: 8.0, finalScore: 8.5, total10: 8.3, letter: 'B+', gpa4: 3.5, passed: true },
  { semester: 'HK261', code: 'CO2011', name: 'Mô hình hóa Toán học', credits: 3, processScore: 7.8, finalScore: 7.0, total10: 7.3, letter: 'B', gpa4: 3.0, passed: true }
];

const CURRICULUM: CurriculumItem[] = [
  { code: 'MT1003', name: 'Giải tích 1', credits: 4, block: 'Toán & Khoa học cơ bản', mandatory: true, recommendedSem: 1, completed: true },
  { code: 'CO1005', name: 'Nhập môn Điện toán', credits: 3, block: 'Cơ sở ngành', mandatory: true, recommendedSem: 1, completed: true },
  { code: 'CO1027', name: 'Kỹ thuật Lập trình', credits: 3, block: 'Cơ sở ngành', mandatory: true, recommendedSem: 2, completed: true },
  { code: 'CO2003', name: 'Cấu trúc Dữ liệu và Giải thuật', credits: 4, block: 'Cơ sở ngành', mandatory: true, recommendedSem: 3, completed: true },
  { code: 'CO2007', name: 'Kiến trúc Máy tính', credits: 4, block: 'Cơ sở ngành', mandatory: true, recommendedSem: 4, completed: false },
  { code: 'CO3001', name: 'Công nghệ Phần mềm', credits: 3, block: 'Chuyên ngành', mandatory: true, recommendedSem: 5, completed: false },
  { code: 'CO3029', name: 'Khai phá Dữ liệu', credits: 3, block: 'Tự chọn chuyên ngành', mandatory: false, recommendedSem: 6, completed: false }
];

export function GradesPage({ session, onNavigate }: { session: StudentSession; onNavigate: (route: AppRoute) => void }) {
  const [tab, setTab] = useState<'grades' | 'curriculum'>('grades');
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [mandatoryFilter, setMandatoryFilter] = useState<'ALL' | 'MANDATORY' | 'ELECTIVE'>('ALL');

  const totalCredits = ENROLLMENTS.reduce((sum, e) => sum + (e.passed ? e.credits : 0), 0);
  const gpa4 = (ENROLLMENTS.reduce((sum, e) => sum + e.gpa4 * e.credits, 0) / totalCredits).toFixed(2);
  const avg10 = (ENROLLMENTS.reduce((sum, e) => sum + e.total10 * e.credits, 0) / totalCredits).toFixed(2);

  const visibleGrades = ENROLLMENTS.filter(e => semesterFilter === 'ALL' || e.semester === semesterFilter);
  const visibleCurriculum = CURRICULUM.filter(item => {
    if (mandatoryFilter === 'MANDATORY') return item.mandatory;
    if (mandatoryFilter === 'ELECTIVE') return !item.mandatory;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-100">
      <PortalHeader title="Kết quả học tập & CTĐT" subtitle="Bảng điểm học kỳ, GPA & tiến độ tích lũy" session={session} onNavigate={onNavigate} />
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <SummaryKpis gpa4={gpa4} avg10={avg10} totalCredits={totalCredits} />
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${tab === 'grades' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            onClick={() => setTab('grades')}
          >
            <i className="fa fa-graduation-cap mr-1.5" /> Bảng điểm học kỳ
          </button>
          <button
            type="button"
            className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${tab === 'curriculum' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            onClick={() => setTab('curriculum')}
          >
            <i className="fa fa-sitemap mr-1.5" /> Khung CTĐT
          </button>
        </div>

        {tab === 'grades' ? (
          <GradesTable grades={visibleGrades} semesterFilter={semesterFilter} onSemesterChange={setSemesterFilter} />
        ) : (
          <CurriculumTable items={visibleCurriculum} filter={mandatoryFilter} onFilterChange={setMandatoryFilter} />
        )}
      </main>
    </div>
  );
}

function SummaryKpis({ gpa4, avg10, totalCredits }: { gpa4: string; avg10: string; totalCredits: number }) {
  const pct = Math.min(100, Math.round((totalCredits / 128) * 100));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">GPA tích lũy (Hệ 4)</div>
        <div className="mt-1 text-2xl font-bold text-blue-700">{gpa4}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-500">Điểm TB tích lũy (Hệ 10)</div>
        <div className="mt-1 text-2xl font-bold text-slate-900">{avg10}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Tín chỉ tích lũy</span>
          <span className="font-semibold text-emerald-700">{totalCredits} / 128 TC ({pct}%)</span>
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
  grades: readonly EnrollmentGrade[];
  semesterFilter: string;
  onSemesterChange: (v: string) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Chi tiết điểm học phần</h2>
        <select
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
          value={semesterFilter}
          onChange={e => onSemesterChange(e.target.value)}
        >
          <option value="ALL">Tất cả học kỳ</option>
          <option value="HK251">HK251</option>
          <option value="HK252">HK252</option>
          <option value="HK261">HK261</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5">HK</th><th className="px-3 py-2.5">Mã MH</th><th className="px-3 py-2.5">Tên môn học</th>
              <th className="px-3 py-2.5">TC</th><th className="px-3 py-2.5">Quá trình</th><th className="px-3 py-2.5">Cuối kỳ</th>
              <th className="px-3 py-2.5">Tổng kết</th><th className="px-3 py-2.5">Điểm chữ</th><th className="px-3 py-2.5">Kết quả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {grades.map(g => (
              <tr key={`${g.semester}-${g.code}`}>
                <td className="px-3 py-2.5 font-mono text-slate-500">{g.semester}</td>
                <td className="px-3 py-2.5 font-semibold text-slate-900">{g.code}</td>
                <td className="px-3 py-2.5">{g.name}</td>
                <td className="px-3 py-2.5">{g.credits}</td>
                <td className="px-3 py-2.5 font-mono">{g.processScore}</td>
                <td className="px-3 py-2.5 font-mono">{g.finalScore}</td>
                <td className="px-3 py-2.5 font-mono font-semibold text-blue-700">{g.total10}</td>
                <td className="px-3 py-2.5 font-semibold">{g.letter}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded px-2 py-0.5 font-semibold ${g.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {g.passed ? 'Đạt' : 'Học lại'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CurriculumTable({
  items,
  filter,
  onFilterChange
}: {
  items: readonly CurriculumItem[];
  filter: 'ALL' | 'MANDATORY' | 'ELECTIVE';
  onFilterChange: (v: 'ALL' | 'MANDATORY' | 'ELECTIVE') => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Chương trình đào tạo Kỹ sư Chính quy</h2>
        <div className="flex gap-1.5 text-xs">
          {([
            ['ALL', 'Tất cả'],
            ['MANDATORY', 'Bắt buộc'],
            ['ELECTIVE', 'Tự chọn']
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`cursor-pointer rounded-md px-2.5 py-1 font-medium ${filter === key ? 'bg-blue-700 text-white' : 'border border-slate-300 bg-white text-slate-600'}`}
              onClick={() => onFilterChange(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5">Mã MH</th><th className="px-3 py-2.5">Tên học phần</th><th className="px-3 py-2.5">Khối kiến thức</th>
              <th className="px-3 py-2.5">TC</th><th className="px-3 py-2.5">Loại</th><th className="px-3 py-2.5">HK khuyến nghị</th><th className="px-3 py-2.5">Tiến độ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map(it => (
              <tr key={it.code}>
                <td className="px-3 py-2.5 font-semibold">{it.code}</td>
                <td className="px-3 py-2.5">{it.name}</td>
                <td className="px-3 py-2.5 text-slate-600">{it.block}</td>
                <td className="px-3 py-2.5">{it.credits}</td>
                <td className="px-3 py-2.5">{it.mandatory ? 'Bắt buộc' : 'Tự chọn'}</td>
                <td className="px-3 py-2.5">HK{it.recommendedSem}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded px-2 py-0.5 font-semibold ${it.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {it.completed ? 'Đã hoàn thành' : 'Chưa học'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
