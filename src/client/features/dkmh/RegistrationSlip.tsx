import type { Course, CourseId, GroupId, KetquaId, RegistrationRecord } from '../../../shared/types.ts';
import { MAX_CREDITS, getEffectiveRegisteredCount, getTotalCredits } from './dkmhStore.ts';
import type { GroupLookupEntry } from './schedule.ts';

export function DkmhLeftSidebar({
  totalCourses,
  totalGroups,
  onOpenTimetable,
  onOpenHistory,
  onConfirm
}: {
  totalCourses: number | null;
  totalGroups: number | null;
  onOpenTimetable: () => void;
  onOpenHistory: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-sky-50 px-3.5 py-2.5">
          <h4 className="text-xs font-semibold text-sky-900"><i className="fa fa-clock-o mr-1" /> Đợt đăng ký</h4>
        </div>
        <div className="p-2">
          <div className="flex items-center gap-2.5 rounded-lg bg-blue-50 px-3 py-2 text-xs">
            <i className="fa fa-long-arrow-right text-blue-700" />
            <div>
              <div className="font-semibold text-slate-900">HK262_D2</div>
              <div className="text-slate-500">Đợt 2 - Hiệu chỉnh ĐKMH</div>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-sky-50 px-3.5 py-2.5">
          <h4 className="text-xs font-semibold text-sky-900"><i className="fa fa-info-circle mr-1" /> Lịch &amp; Thông tin</h4>
        </div>
        <div className="space-y-1.5 p-3.5 text-xs text-slate-700">
          <p><strong>Trạng thái:</strong> <span className="font-semibold text-emerald-600">Được phép đăng ký</span></p>
          <p><strong>Tín chỉ tối đa:</strong> {MAX_CREDITS} TC</p>
          <p><strong>Tổng môn mở lớp:</strong> {totalCourses !== null ? totalCourses.toLocaleString('vi-VN') : '...'} môn</p>
          <p><strong>Tổng nhóm lớp:</strong> {totalGroups !== null ? totalGroups.toLocaleString('vi-VN') : '...'} nhóm</p>
          <hr className="my-2.5 border-slate-200" />
          <div className="space-y-2">
            <button type="button" className="w-full cursor-pointer rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700" onClick={onOpenTimetable}>
              <i className="fa fa-calendar mr-1" /> Thời khóa biểu dự kiến
            </button>
            <button type="button" className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" onClick={onOpenHistory}>
              <i className="fa fa-history mr-1" /> Lịch sử đăng ký
            </button>
            <button type="button" className="w-full cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700" onClick={onConfirm}>
              <i className="fa fa-check-square-o mr-1" /> Xác nhận kết quả ĐK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegistrationSlip({
  registrations,
  groupById,
  courseById,
  confirmed,
  onOpenSwitch,
  onCancel
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  courseById: ReadonlyMap<CourseId, Course>;
  confirmed: boolean;
  onOpenSwitch: (ketquaId: KetquaId) => void;
  onCancel: (ketquaId: KetquaId, maMH: string) => void;
}) {
  const totalCredits = getTotalCredits(registrations, courseById);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <h3 className="text-sm font-semibold text-slate-800"><i className="fa fa-check-circle mr-1.5 text-emerald-600" /> Phiếu đăng ký</h3>
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${confirmed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
          {confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
        </span>
      </div>
      <div className="overflow-x-auto p-3.5">
        {registrations.length === 0 ? (
          <p className="text-xs text-slate-500">Chưa có môn học nào trong phiếu đăng ký. Hãy chọn môn học ở bảng phía trên.</p>
        ) : (
          <SlipTable registrations={registrations} groupById={groupById} totalCredits={totalCredits} onOpenSwitch={onOpenSwitch} onCancel={onCancel} />
        )}
      </div>
    </div>
  );
}

function SlipTable({
  registrations,
  groupById,
  totalCredits,
  onOpenSwitch,
  onCancel
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  totalCredits: number;
  onOpenSwitch: (ketquaId: KetquaId) => void;
  onCancel: (ketquaId: KetquaId, maMH: string) => void;
}) {
  return (
    <table className="w-full border-collapse text-left text-xs">
      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
        <tr>
          <th className="px-2.5 py-2">STT</th><th className="px-2.5 py-2">Mã MH</th><th className="px-2.5 py-2">Tên môn học</th>
          <th className="px-2.5 py-2">Số TC</th><th className="px-2.5 py-2">Nhóm lớp</th><th className="px-2.5 py-2">Sĩ số</th><th className="px-2.5 py-2">Thao tác</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {registrations.map((r, idx) => {
          const entry = groupById.get(r.nlmhId);
          if (!entry) return null;
          const { course, group } = entry;
          return (
            <tr key={r.ketquaId}>
              <td className="px-2.5 py-2">{idx + 1}</td>
              <td className="px-2.5 py-2 font-semibold">{course.maMH}</td>
              <td className="px-2.5 py-2">{course.tenMH}</td>
              <td className="px-2.5 py-2">{course.soTinChi}</td>
              <td className="px-2.5 py-2">
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">{group.nhomLop}</span>
              </td>
              <td className="px-2.5 py-2">{getEffectiveRegisteredCount(group, registrations)}/{group.siSoToiDa ?? '?'}</td>
              <td className="px-2.5 py-2 whitespace-nowrap">
                <button type="button" className="mr-1.5 cursor-pointer rounded bg-sky-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-700" onClick={() => onOpenSwitch(r.ketquaId)}>
                  <i className="fa fa-exchange" /> Đổi nhóm
                </button>
                <button type="button" className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700" onClick={() => onCancel(r.ketquaId, course.maMH)}>
                  <i className="fa fa-trash" /> Hủy
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
        <tr>
          <td colSpan={3} className="px-2.5 py-2">Tổng cộng ({registrations.length} môn)</td>
          <td colSpan={4} className="px-2.5 py-2">{totalCredits} / {MAX_CREDITS} tín chỉ</td>
        </tr>
      </tfoot>
    </table>
  );
}
