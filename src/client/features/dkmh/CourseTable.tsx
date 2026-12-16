import { Fragment } from 'react';
import type { ClassGroup, Course, CourseId, GroupId, RegistrationRecord, ScheduleSlot } from '../../../shared/types.ts';
import { getEffectiveRegisteredCount, isCourseRegistered } from './dkmhStore.ts';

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
    <table className="table table-condensed">
      <thead>
        <tr className="active">
          <th style={{ width: 45 }}>STT</th>
          <th style={{ width: 30 }} />
          <th style={{ width: 100 }}>Mã MH</th>
          <th>Tên MH</th>
          <th style={{ width: 85 }}>Số tín chỉ</th>
          <th style={{ width: 65 }}>BB/TC</th>
          <th style={{ width: 35 }} />
        </tr>
      </thead>
      <tbody>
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
  if (loadError) {
    return <tr><td colSpan={7} className="text-center text-red">Không thể tải dữ liệu môn học.</td></tr>;
  }
  if (loading) {
    return <tr><td colSpan={7} className="text-center text-muted">Đang tải dữ liệu môn học HK262_D2...</td></tr>;
  }
  if (courses.length === 0) {
    return <tr><td colSpan={7} className="text-center text-muted">Không tìm thấy môn học phù hợp.</td></tr>;
  }

  return (
    <>
      {courses.map((c, idx) => {
        const expanded = expandedIds.has(c.monHocId);
        const checked = isCourseRegistered(c.monHocId, registrations);
        return (
          <Fragment key={c.monHocId}>
            <tr className={`course-row ${checked ? 'checked' : ''}`} onClick={() => onToggle(c.monHocId)}>
              <td>{startIndex + idx + 1}</td>
              <td>{checked ? <i className="fa fa-check text-green" /> : null}</td>
              <td><strong>{c.maMH}</strong></td>
              <td>{c.tenMH}</td>
              <td>{c.soTinChi}</td>
              <td>{c.bbTc}</td>
              <td><i className={`arrow fa ${expanded ? 'fa-angle-down' : 'fa-angle-right'}`} /></td>
            </tr>
            {expanded ? (
              <tr className="detail-row">
                <td colSpan={7}>
                  <CourseDetailPanel course={c} registered={checked} registrations={registrations} onRegisterGroup={onRegisterGroup} />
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
  registrations,
  onRegisterGroup
}: {
  course: Course;
  registered: boolean;
  registrations: readonly RegistrationRecord[];
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}) {
  return (
    <div className="detail-panel">
      <div className="detail-panel-header">{course.maMH} - {course.tenMH}</div>
      <table className="gridTable">
        <thead>
          <tr>
            <th>Nhóm lớp</th><th>DK / Sĩ số</th><th>Ngôn ngữ</th><th>Nhóm LT</th>
            <th>Giảng viên</th><th>Nhóm BT</th><th>GV BT/TN</th><th>Sĩ số LT</th><th>#</th>
          </tr>
        </thead>
        <tbody>
          {course.classGroups.map(grp => (
            <GroupRow
              key={grp.nlmhId}
              course={course}
              group={grp}
              registered={registered}
              registrations={registrations}
              onRegisterGroup={onRegisterGroup}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupRow({
  course,
  group,
  registered,
  registrations,
  onRegisterGroup
}: {
  course: Course;
  group: ClassGroup;
  registered: boolean;
  registrations: readonly RegistrationRecord[];
  onRegisterGroup: (nlmhId: GroupId, monHocId: CourseId) => void;
}) {
  const effCount = getEffectiveRegisteredCount(group, registrations);
  const maxCount = group.siSoToiDa ?? '?';
  const isFull = group.siSoToiDa !== null && effCount >= group.siSoToiDa;
  const isSelectedGroup = registrations.some(r => r.nlmhId === group.nlmhId);

  return (
    <>
      <tr className="group-header-row">
        <td><strong>{group.nhomLop}</strong></td>
        <td><span className={isFull ? 'text-red' : 'text-green'}><strong>{effCount}/{maxCount}</strong></span></td>
        <td>{group.ngonNgu}</td>
        <td>{group.nhomLT}</td>
        <td>{group.giangVien}</td>
        <td>{group.nhomBT}</td>
        <td>{group.giangVienBTTN}</td>
        <td>{group.siSoLT}</td>
        <td>
          {isSelectedGroup ? (
            <span className="label label-success"><i className="fa fa-check" /> Đã chọn</span>
          ) : (
            <button
              type="button"
              className="btn btn-xs btn-primary"
              disabled={registered || isFull}
              onClick={() => onRegisterGroup(group.nlmhId, course.monHocId)}
            >
              {isFull ? 'Đầy' : 'Chọn'}
            </button>
          )}
        </td>
      </tr>
      <tr>
        <td />
        <td colSpan={8}>
          <table className="schedule-subtable">
            <thead>
              <tr><th>Thứ</th><th>Tiết</th><th>Phòng</th><th>CS</th><th>BT/TN</th><th>Tuần học</th></tr>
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
    return <tr><td colSpan={6} className="text-muted">Chưa có lịch cụ thể</td></tr>;
  }
  return (
    <>
      {schedules.map((s, idx) => (
        <tr key={idx}>
          <td>{s.thu}</td>
          <td className="tiet-mono">{s.tiet}</td>
          <td>{s.phong}</td>
          <td>{s.cs}</td>
          <td>{s.btTn}</td>
          <td className="tuan-mono">{s.tuanHoc}</td>
        </tr>
      ))}
    </>
  );
}
