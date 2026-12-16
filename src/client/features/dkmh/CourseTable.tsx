import { Fragment, useMemo } from 'react';
import type { ClassGroup, Course, CourseId, GroupId, RegistrationRecord, ScheduleSlot } from '../../../shared/types.ts';
import { IconCheck, IconChevronDown, IconChevronRight } from '../../core/Icons.tsx';

interface CourseTableProps {
  courses: readonly Course[];
  startIndex: number;
  loading: boolean;
  loadError: boolean;
  registrations: readonly RegistrationRecord[];
  expandedIds: ReadonlySet<CourseId>;
  onToggle: (id: CourseId) => void;
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}

export function CourseTable(props: CourseTableProps) {
  return (
    <table className="w-full border-collapse text-left text-xs">
      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100 text-slate-600">
        <tr>
          <th className="w-12 px-2.5 py-2">STT</th>
          <th className="w-7 px-1 py-2" />
          <th className="w-24 px-2.5 py-2">Mã MH</th>
          <th className="px-2.5 py-2">Tên MH</th>
          <th className="w-20 px-2.5 py-2">Số tín chỉ</th>
          <th className="w-16 px-2.5 py-2">BB/TC</th>
          <th className="w-8 p-2" />
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        <CourseTableBody {...props} />
      </tbody>
    </table>
  );
}

function CourseTableBody({
  courses,
  startIndex,
  loading,
  loadError,
  registrations,
  expandedIds,
  onToggle,
  onRegisterGroup
}: CourseTableProps) {
  const registeredCourseIds = useMemo(() => new Set(registrations.map(r => r.monHocId)), [registrations]);
  const selectedGroupIds = useMemo(() => new Set(registrations.map(r => r.nlmhId)), [registrations]);

  if (loadError) {
    return <tr><td colSpan={7} className="px-3 py-6 text-center text-red-600">Không thể tải dữ liệu môn học.</td></tr>;
  }
  if (loading && courses.length === 0) {
    return <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Đang tải dữ liệu môn học HK262_D2...</td></tr>;
  }
  if (courses.length === 0) {
    return <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Không tìm thấy môn học phù hợp.</td></tr>;
  }

  return (
    <>
      {courses.map((c, idx) => {
        const expanded = expandedIds.has(c.monHocId);
        const checked = registeredCourseIds.has(c.monHocId);
        return (
          <Fragment key={c.monHocId}>
            <tr
              className={`cursor-pointer transition hover:bg-blue-50/50 ${checked ? 'bg-emerald-50/70' : ''}`}
              onClick={() => onToggle(c.monHocId)}
            >
              <td className="px-2.5 py-2">{startIndex + idx + 1}</td>
              <td className="px-1 py-2">{checked ? <IconCheck className="size-3.5 text-emerald-600" /> : null}</td>
              <td className="px-2.5 py-2 font-semibold text-slate-900">{c.maMH}</td>
              <td className="px-2.5 py-2 text-slate-700">{c.tenMH}</td>
              <td className="px-2.5 py-2">{c.soTinChi}</td>
              <td className="px-2.5 py-2">{c.bbTc}</td>
              <td className="p-2 text-slate-400">
                {expanded ? <IconChevronDown className="size-3.5" /> : <IconChevronRight className="size-3.5" />}
              </td>
            </tr>
            {expanded ? (
              <tr className="bg-slate-50">
                <td colSpan={7} className="p-2.5">
                  <CourseDetailPanel course={c} registered={checked} selectedGroupIds={selectedGroupIds} onRegisterGroup={onRegisterGroup} />
                </td>
              </tr>
            ) : null}
          </Fragment>
        );
      })}
    </>
  );
}

function CourseDetailPanel({
  course,
  registered,
  selectedGroupIds,
  onRegisterGroup
}: {
  course: Course;
  registered: boolean;
  selectedGroupIds: ReadonlySet<GroupId>;
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800">
        {course.maMH} - {course.tenMH}
      </div>
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th className="px-2 py-1.5">Nhóm lớp</th>
            <th className="px-2 py-1.5">DK / Sĩ số</th>
            <th className="px-2 py-1.5">Ngôn ngữ</th>
            <th className="px-2 py-1.5">Nhóm LT</th>
            <th className="px-2 py-1.5">Giảng viên</th>
            <th className="px-2 py-1.5">Nhóm BT</th>
            <th className="px-2 py-1.5">GV BT/TN</th>
            <th className="px-2 py-1.5">Sĩ số LT</th>
            <th className="px-2 py-1.5">#</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {course.classGroups.map(grp => (
            <GroupRow
              key={grp.nlmhId}
              courseId={course.monHocId}
              group={grp}
              registered={registered}
              isSelected={selectedGroupIds.has(grp.nlmhId)}
              onRegisterGroup={onRegisterGroup}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupActionCell({
  isSelected,
  registered,
  isFull,
  onRegister
}: {
  isSelected: boolean;
  registered: boolean;
  isFull: boolean;
  onRegister: () => void;
}) {
  if (isSelected) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        <IconCheck className="size-3" /> Đã chọn
      </span>
    );
  }
  return (
    <button
      type="button"
      className="cursor-pointer rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
      disabled={registered || isFull}
      onClick={onRegister}
    >
      {isFull ? 'Đầy' : 'Chọn'}
    </button>
  );
}

function GroupRow({
  courseId,
  group,
  registered,
  isSelected,
  onRegisterGroup
}: {
  courseId: CourseId;
  group: ClassGroup;
  registered: boolean;
  isSelected: boolean;
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}) {
  const count = group.daDangKy ?? 0;
  const maxCount = group.siSoToiDa ?? '?';
  const isFull = group.siSoToiDa !== null && count >= group.siSoToiDa;

  return (
    <>
      <tr className="bg-white">
        <td className="px-2 py-1.5 font-semibold">{group.nhomLop}</td>
        <td className={`px-2 py-1.5 font-semibold ${isFull ? 'text-red-600' : 'text-emerald-600'}`}>{count}/{maxCount}</td>
        <td className="px-2 py-1.5">{group.ngonNgu}</td>
        <td className="px-2 py-1.5">{group.nhomLT}</td>
        <td className="px-2 py-1.5">{group.giangVien}</td>
        <td className="px-2 py-1.5">{group.nhomBT}</td>
        <td className="px-2 py-1.5">{group.giangVienBTTN}</td>
        <td className="px-2 py-1.5">{group.siSoLT}</td>
        <td className="px-2 py-1.5">
          <GroupActionCell
            isSelected={isSelected}
            registered={registered}
            isFull={isFull}
            onRegister={() => onRegisterGroup(group.nlmhId, courseId)}
          />
        </td>
      </tr>
      <tr className="bg-slate-50/70">
        <td />
        <td colSpan={8} className="px-2 py-1.5">
          <table className="w-full border-collapse text-left text-[11px] text-slate-600">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1">Thứ</th>
                <th className="py-1">Tiết</th>
                <th className="py-1">Phòng</th>
                <th className="py-1">CS</th>
                <th className="py-1">BT/TN</th>
                <th className="py-1">Tuần học</th>
              </tr>
            </thead>
            <tbody><ScheduleRows schedules={group.schedules} /></tbody>
          </table>
        </td>
      </tr>
    </>
  );
}

function ScheduleRows({ schedules }: { schedules: readonly ScheduleSlot[] }) {
  if (schedules.length === 0) {
    return <tr><td colSpan={6} className="py-1 text-slate-400">Chưa có lịch cụ thể</td></tr>;
  }
  return (
    <>
      {schedules.map((s, idx) => (
        <tr key={idx}>
          <td className="py-0.5">{s.thu}</td>
          <td className="py-0.5 font-mono">{s.tiet}</td>
          <td className="py-0.5">{s.phong}</td>
          <td className="py-0.5">{s.cs}</td>
          <td className="py-0.5">{s.btTn}</td>
          <td className="py-0.5 font-mono">{s.tuanHoc}</td>
        </tr>
      ))}
    </>
  );
}
