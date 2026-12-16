import type { Course, CourseId, GroupId, KetquaId, RegistrationRecord } from '../../../shared/types.ts';
import { MAX_CREDITS, getEffectiveRegisteredCount, getTotalCredits } from './dkmhStore.ts';
import type { GroupLookupEntry } from './schedule.ts';

interface LeftSidebarProps {
  totalCourses: number | null;
  totalGroups: number | null;
  onOpenTimetable: () => void;
  onOpenHistory: () => void;
  onConfirm: () => void;
}

export function DkmhLeftSidebar({
  totalCourses,
  totalGroups,
  onOpenTimetable,
  onOpenHistory,
  onConfirm
}: LeftSidebarProps) {
  return (
    <div className="dkmh-left">
      <div className="box box-info">
        <div className="box-header with-border"><h4 className="box-title"><i className="fa fa-clock-o" /> Đợt đăng ký</h4></div>
        <div className="box-body no-padding" id="divDotDKResponse">
          <table className="table table-hover">
            <tbody>
              <tr className="pointer active">
                <td><i className="fa fa-long-arrow-right text-blue" /></td>
                <td><strong>HK262_D2</strong><br /><small className="text-muted">Đợt 2 - Hiệu chỉnh ĐKMH</small></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="box box-info">
        <div className="box-header with-border"><h4 className="box-title"><i className="fa fa-info-circle" /> Lịch &amp; Thông tin</h4></div>
        <div className="box-body">
          <p><strong>Trạng thái:</strong> <span className="text-green">Được phép đăng ký</span></p>
          <p><strong>Tín chỉ tối đa:</strong> <span>{MAX_CREDITS}</span> TC</p>
          <p><strong>Tổng môn mở lớp:</strong> <span>{totalCourses !== null ? totalCourses.toLocaleString('vi-VN') : '...'}</span> môn</p>
          <p><strong>Tổng nhóm lớp:</strong> <span>{totalGroups !== null ? totalGroups.toLocaleString('vi-VN') : '...'}</span> nhóm</p>
          <hr />
          <div className="left-tools">
            <button type="button" className="btn btn-block btn-info btn-sm" onClick={onOpenTimetable}>
              <i className="fa fa-calendar" /> Thời khóa biểu dự kiến
            </button>
            <button type="button" className="btn btn-block btn-default btn-sm" onClick={onOpenHistory}>
              <i className="fa fa-history" /> Lịch sử đăng ký
            </button>
            <button type="button" className="btn btn-block btn-success btn-sm" onClick={onConfirm}>
              <i className="fa fa-check-square-o" /> Xác nhận kết quả ĐK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RegistrationSlipProps {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  courseById: ReadonlyMap<CourseId, Course>;
  confirmed: boolean;
  onOpenSwitch: (ketquaId: KetquaId) => void;
  onCancel: (ketquaId: KetquaId, maMH: string) => void;
}

export function RegistrationSlip({
  registrations,
  groupById,
  courseById,
  confirmed,
  onOpenSwitch,
  onCancel
}: RegistrationSlipProps) {
  const totalCredits = getTotalCredits(registrations, courseById);
  return (
    <div id="divKetQuaDangKyResponse" className="box box-primary">
      <div className="box-header with-border">
        <h3 className="box-title"><i className="fa fa-check-circle" /> Phiếu đăng ký</h3>
        <div className="box-tools">
          <span className={`label ${confirmed ? 'label-success' : 'label-warning'}`}>
            {confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
          </span>
        </div>
      </div>
      <div className="box-body" id="phieuDangKyBody">
        {registrations.length === 0 ? (
          <p className="text-muted">Chưa có môn học nào trong phiếu đăng ký. Hãy chọn môn học ở bảng phía trên.</p>
        ) : (
          <SlipTable
            registrations={registrations}
            groupById={groupById}
            totalCredits={totalCredits}
            onOpenSwitch={onOpenSwitch}
            onCancel={onCancel}
          />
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
    <table className="table table-striped table-condensed">
      <thead>
        <tr className="active">
          <th>STT</th><th>Mã MH</th><th>Tên môn học</th><th>Số TC</th><th>Nhóm lớp</th><th>Sĩ số</th><th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {registrations.map((r, idx) => {
          const entry = groupById.get(r.nlmhId);
          if (!entry) return null;
          const { course, group } = entry;
          return (
            <tr key={r.ketquaId}>
              <td>{idx + 1}</td>
              <td><strong>{course.maMH}</strong></td>
              <td>{course.tenMH}</td>
              <td>{course.soTinChi}</td>
              <td><span className="label label-primary">{group.nhomLop}</span></td>
              <td>{getEffectiveRegisteredCount(group, registrations)}/{group.siSoToiDa ?? '?'}</td>
              <td>
                <button type="button" className="btn btn-xs btn-info" onClick={() => onOpenSwitch(r.ketquaId)}>
                  <i className="fa fa-exchange" /> Đổi nhóm
                </button>{' '}
                <button type="button" className="btn btn-xs btn-danger" onClick={() => onCancel(r.ketquaId, course.maMH)}>
                  <i className="fa fa-trash" /> Hủy
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr className="active">
          <td colSpan={3}><strong>Tổng cộng ({registrations.length} môn)</strong></td>
          <td colSpan={4}><strong>{totalCredits} / {MAX_CREDITS} tín chỉ</strong></td>
        </tr>
      </tfoot>
    </table>
  );
}
