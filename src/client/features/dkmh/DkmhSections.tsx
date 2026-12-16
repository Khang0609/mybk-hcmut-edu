import type { GroupLookupEntry } from '../../../shared/schedule.ts';
import type { Course, CourseId, GroupId, RegistrationRecord } from '../../../shared/types.ts';
import { IconCalendar, IconEdit, IconFileText, IconList } from '../../core/Icons.tsx';
import { getTotalCredits } from './dkmhStore.ts';

export type DkmhSectionId = 'semesters' | 'summary' | 'workspace';

export function SemesterSection({ onSelectSemester }: { onSelectSemester: () => void }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="bg-blue-700 px-4 py-3 text-white">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <IconCalendar className="size-4" /> DANH SÁCH ĐỢT ĐĂNG KÝ MÔN HỌC
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="w-14 px-3 py-2.5">STT</th>
              <th className="px-3 py-2.5">Mã học kỳ</th>
              <th className="px-3 py-2.5">Tên đợt đăng ký</th>
              <th className="px-3 py-2.5">Thời gian</th>
              <th className="px-3 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr className="cursor-pointer transition hover:bg-blue-50/60" onClick={onSelectSemester}>
              <td className="p-3">1</td>
              <td className="p-3">
                <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">HK262_D2</span>
              </td>
              <td className="p-3 font-medium text-slate-900">
                (HK262_D2) Đăng ký bổ sung - Hiệu chỉnh môn học học kỳ 2/2025-2026
              </td>
              <td className="p-3 text-slate-600">Dữ liệu snapshot ngày 14/12/2026</td>
              <td className="p-3">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Đang mở (SQLite)</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SummarySection({
  registrations,
  groupById,
  courseById,
  confirmed,
  onShowSemesters,
  onShowWorkspace
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  courseById: ReadonlyMap<CourseId, Course>;
  confirmed: boolean;
  onShowSemesters: () => void;
  onShowWorkspace: () => void;
}) {
  const totalCredits = getTotalCredits(registrations, courseById);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="bg-blue-700 px-4 py-3 text-white">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <IconFileText className="size-4" /> BẢNG ĐĂNG KÝ MÔN HỌC
        </h3>
      </div>
      <div className="space-y-4 p-4">
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <h4 className="text-sm font-semibold text-slate-800">(HK262_D2) Kết quả đăng ký hiện tại</h4>
          </div>
          <div className="overflow-x-auto p-3.5">
            <SummaryTable registrations={registrations} groupById={groupById} confirmed={confirmed} totalCredits={totalCredits} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            onClick={onShowSemesters}
          >
            <IconList className="size-3.5" /> Danh sách đợt ĐK
          </button>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            onClick={onShowWorkspace}
          >
            <IconEdit className="size-3.5" /> ĐĂNG KÝ / HIỆU CHỈNH
          </button>
        </div>
      </div>
    </section>
  );
}

function SummaryTable({
  registrations,
  groupById,
  confirmed,
  totalCredits
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  confirmed: boolean;
  totalCredits: number;
}) {
  if (registrations.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Bạn chưa đăng ký môn học nào cho học kỳ HK262_D2. Nhấn <strong>ĐĂNG KÝ / HIỆU CHỈNH</strong> để bắt đầu.
      </p>
    );
  }

  return (
    <table className="w-full border-collapse text-left text-xs sm:text-sm">
      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
        <tr>
          <th className="px-2.5 py-2">STT</th>
          <th className="px-2.5 py-2">Mã MH</th>
          <th className="px-2.5 py-2">Tên môn học</th>
          <th className="px-2.5 py-2">Số TC</th>
          <th className="px-2.5 py-2">Nhóm lớp</th>
          <th className="px-2.5 py-2">Trạng thái</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {registrations.map((r, idx) => {
          const entry = groupById.get(r.nlmhId);
          if (!entry) return null;
          return (
            <tr key={r.ketquaId}>
              <td className="px-2.5 py-2">{idx + 1}</td>
              <td className="px-2.5 py-2 font-semibold">{entry.course.maMH}</td>
              <td className="px-2.5 py-2">{entry.course.tenMH}</td>
              <td className="px-2.5 py-2">{entry.course.soTinChi}</td>
              <td className="px-2.5 py-2">{entry.group.nhomLop}</td>
              <td className="px-2.5 py-2">
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${confirmed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
        <tr>
          <td colSpan={3} className="px-2.5 py-2">Tổng tín chỉ</td>
          <td colSpan={3} className="px-2.5 py-2">{totalCredits} TC</td>
        </tr>
      </tfoot>
    </table>
  );
}
