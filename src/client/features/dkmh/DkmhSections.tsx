import type { Course, RegistrationRecord } from '../../../shared/types.ts';
import type { GroupLookupEntry } from './schedule.ts';
import { getTotalCredits } from './dkmhStore.ts';

export type DkmhSectionId = 'semesters' | 'summary' | 'workspace';

interface SemesterSectionProps {
  onSelectSemester: () => void;
}

export function SemesterSection({ onSelectSemester }: SemesterSectionProps) {
  return (
    <section id="div-DanhSachHocKy" className="view-section">
      <div className="box box-primary box-solid">
        <div className="box-header with-border">
          <h3 className="box-title"><i className="fa fa-calendar" /> DANH SÁCH ĐỢT ĐĂNG KÝ MÔN HỌC</h3>
        </div>
        <div className="box-body no-padding table-wrap">
          <table className="table table-striped table-hover">
            <thead>
              <tr className="active">
                <th style={{ width: 60 }}>STT</th>
                <th>Mã học kỳ</th>
                <th>Tên đợt đăng ký</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              <tr className="pointer" onClick={onSelectSemester}>
                <td>1</td>
                <td><span className="label label-primary">HK262_D2</span></td>
                <td><strong>(HK262_D2) Đăng ký bổ sung - Hiệu chỉnh môn học học kỳ 2/2025-2026</strong></td>
                <td>Dữ liệu snapshot ngày 14/12/2026</td>
                <td><span className="label label-success">Đang mở (Offline)</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

interface SummarySectionProps {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<number, GroupLookupEntry>;
  courseById: ReadonlyMap<number, Course>;
  confirmed: boolean;
  onShowSemesters: () => void;
  onShowWorkspace: () => void;
}

export function SummarySection({
  registrations,
  groupById,
  courseById,
  confirmed,
  onShowSemesters,
  onShowWorkspace
}: SummarySectionProps) {
  const totalCredits = getTotalCredits(registrations, courseById as ReadonlyMap<Course['monHocId'], Course>);

  return (
    <section id="div-KetQuaDKView" className="view-section">
      <div className="box box-primary box-solid">
        <div className="box-header with-border">
          <h3 className="box-title"><i className="fa fa-list-alt" /> BẢNG ĐĂNG KÝ MÔN HỌC</h3>
        </div>
        <div className="box-body">
          <div className="box box-primary">
            <div className="box-header with-border">
              <h4 className="box-title">(HK262_D2) Kết quả đăng ký hiện tại</h4>
            </div>
            <div className="box-body" id="ketQuaViewTableWrap">
              <SummaryTable registrations={registrations} groupById={groupById} confirmed={confirmed} totalCredits={totalCredits} />
            </div>
          </div>
          <div className="view-actions">
            <button type="button" className="btn btn-default" onClick={onShowSemesters}>
              <i className="fa fa-home" /> TRANG CHÍNH
            </button>
            <button type="button" className="btn btn-primary" onClick={onShowWorkspace}>
              <i className="fa fa-edit" /> ĐĂNG KÝ / HIỆU CHỈNH
            </button>
          </div>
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
  groupById: ReadonlyMap<number, GroupLookupEntry>;
  confirmed: boolean;
  totalCredits: number;
}) {
  if (registrations.length === 0) {
    return (
      <p className="text-muted">
        Bạn chưa đăng ký môn học nào cho học kỳ HK262_D2. Nhấn <strong>ĐĂNG KÝ / HIỆU CHỈNH</strong> để bắt đầu.
      </p>
    );
  }

  return (
    <table className="table table-bordered table-condensed">
      <thead>
        <tr className="active">
          <th>STT</th><th>Mã MH</th><th>Tên môn học</th><th>Số TC</th><th>Nhóm lớp</th><th>Trạng thái</th>
        </tr>
      </thead>
      <tbody>
        {registrations.map((r, idx) => {
          const entry = groupById.get(r.nlmhId);
          if (!entry) return null;
          return (
            <tr key={r.ketquaId}>
              <td>{idx + 1}</td>
              <td><strong>{entry.course.maMH}</strong></td>
              <td>{entry.course.tenMH}</td>
              <td>{entry.course.soTinChi}</td>
              <td>{entry.group.nhomLop}</td>
              <td>
                <span className={`label ${confirmed ? 'label-success' : 'label-warning'}`}>
                  {confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr className="active">
          <td colSpan={3}><strong>Tổng tín chỉ</strong></td>
          <td colSpan={3}><strong>{totalCredits} TC</strong></td>
        </tr>
      </tfoot>
    </table>
  );
}
