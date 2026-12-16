import type { ReactNode } from 'react';
import type { ClassGroup, Course, CourseId, GroupId, HistoryEntry, KetquaId, RegistrationRecord } from '../../../shared/types.ts';
import { getEffectiveRegisteredCount } from './dkmhStore.ts';
import { parseDay, parsePeriods, type GroupLookupEntry } from './schedule.ts';

function ModalFrame({ titleIcon, titleText, onClose, children }: {
  titleIcon: string;
  titleText: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="modal-backdrop" style={{ display: 'flex' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h4 className="modal-title"><i className={`fa ${titleIcon}`} /> {titleText}</h4>
            <button type="button" className="close" onClick={onClose}>&times;</button>
          </div>
          <div className="modal-body">{children}</div>
          <div className="modal-footer">
            <button type="button" className="btn btn-default" onClick={onClose}>Đóng</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SwitchGroupModal({
  ketquaId,
  registrations,
  courseById,
  onSwitch,
  onClose
}: {
  ketquaId: KetquaId;
  registrations: readonly RegistrationRecord[];
  courseById: ReadonlyMap<CourseId, Course>;
  onSwitch: (ketquaId: KetquaId, nlmhId: GroupId) => void;
  onClose: () => void;
}) {
  const reg = registrations.find(r => r.ketquaId === ketquaId);
  const course = reg ? courseById.get(reg.monHocId) : undefined;
  if (!reg || !course) return null;

  return (
    <ModalFrame titleIcon="fa-exchange" titleText="Đổi nhóm lớp môn học" onClose={onClose}>
      <p>Môn học: <strong>{course.maMH} - {course.tenMH}</strong> ({course.soTinChi} TC)</p>
      <table className="table table-bordered table-condensed">
        <thead>
          <tr className="active">
            <th>Nhóm lớp</th><th>Số SV tối đa</th><th>Đã ĐK</th><th>Ngôn ngữ</th><th>Lịch học (Thứ / Tiết / Phòng)</th><th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {course.classGroups.map(grp => (
            <SwitchGroupRow key={grp.nlmhId} group={grp} reg={reg} registrations={registrations} onSwitch={onSwitch} />
          ))}
        </tbody>
      </table>
    </ModalFrame>
  );
}

function SwitchGroupRow({
  group,
  reg,
  registrations,
  onSwitch
}: {
  group: ClassGroup;
  reg: RegistrationRecord;
  registrations: readonly RegistrationRecord[];
  onSwitch: (ketquaId: KetquaId, nlmhId: GroupId) => void;
}) {
  const isCurrent = group.nlmhId === reg.nlmhId;
  const effCount = getEffectiveRegisteredCount(group, registrations);
  const maxCount = group.siSoToiDa ?? '-';
  const isFull = group.siSoToiDa !== null && !isCurrent && effCount >= group.siSoToiDa;

  return (
    <tr className={isCurrent ? 'active' : ''}>
      <td>
        <strong>{group.nhomLop}</strong> {isCurrent ? <span className="label label-success">Hiện tại</span> : null}
      </td>
      <td>{maxCount}</td>
      <td>{effCount}</td>
      <td>{group.ngonNgu || '-'}</td>
      <td>
        {group.schedules.length === 0 ? (
          <span className="text-muted">Chưa xếp lịch</span>
        ) : (
          group.schedules.map((s, idx) => (
            <div key={idx}>{s.thu} | Tiết {s.tiet.replace(/[-\s]+/g, ' ').trim()} | {s.phong}</div>
          ))
        )}
      </td>
      <td>
        {isCurrent ? (
          <span className="text-muted">Đang chọn</span>
        ) : (
          <button
            type="button"
            className="btn btn-xs btn-primary"
            disabled={isFull}
            onClick={() => onSwitch(reg.ketquaId, group.nlmhId)}
          >
            {isFull ? 'Hết chỗ' : 'Đổi sang nhóm này'}
          </button>
        )}
      </td>
    </tr>
  );
}

export function HistoryModal({ history, onClose }: { history: readonly HistoryEntry[]; onClose: () => void }) {
  return (
    <ModalFrame titleIcon="fa-history" titleText="Lịch sử đăng ký (Phiên cục bộ)" onClose={onClose}>
      {history.length === 0 ? (
        <p className="text-muted">Chưa có thao tác đăng ký nào được ghi nhận.</p>
      ) : (
        <table className="table table-striped table-condensed">
          <thead>
            <tr className="active"><th>#</th><th>Thời gian</th><th>Thao tác</th><th>Mã MH</th><th>Nhóm</th><th>Chi tiết</th></tr>
          </thead>
          <tbody>
            {history.map((h, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{h.time}</td>
                <td><span className="label label-primary">{h.action}</span></td>
                <td><strong>{h.maMH}</strong></td>
                <td>{h.nhomLop}</td>
                <td>{h.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ModalFrame>
  );
}

interface TimetableCell {
  maMH: string;
  nhomLop: string;
  phong: string;
}

const TIMETABLE_DAYS = [2, 3, 4, 5, 6, 7] as const;

function buildTimetableGrid(
  registrations: readonly RegistrationRecord[],
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>
): Map<string, TimetableCell[]> {
  const grid = new Map<string, TimetableCell[]>();
  for (const reg of registrations) {
    const entry = groupById.get(reg.nlmhId);
    if (!entry) continue;
    for (const s of entry.group.schedules) {
      const day = parseDay(s.thu);
      if (!day || !TIMETABLE_DAYS.includes(day as (typeof TIMETABLE_DAYS)[number])) continue;
      for (const p of parsePeriods(s.tiet)) {
        const key = `${p}:${day}`;
        const list = grid.get(key) ?? [];
        list.push({ maMH: entry.course.maMH, nhomLop: entry.group.nhomLop, phong: s.phong });
        grid.set(key, list);
      }
    }
  }
  return grid;
}

export function TimetableModal({
  registrations,
  groupById,
  onClose
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  onClose: () => void;
}) {
  const grid = buildTimetableGrid(registrations, groupById);
  return (
    <ModalFrame titleIcon="fa-calendar" titleText="Thời khóa biểu dự kiến (HK262_D2)" onClose={onClose}>
      <table className="tkb-grid">
        <thead>
          <tr>
            <th style={{ width: 65 }}>Tiết</th>
            <th>Thứ 2</th><th>Thứ 3</th><th>Thứ 4</th><th>Thứ 5</th><th>Thứ 6</th><th>Thứ 7</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 16 }, (_, idx) => {
            const period = idx + 1;
            return (
              <tr key={period}>
                <td><strong>Tiết {period}</strong></td>
                {TIMETABLE_DAYS.map(day => {
                  const items = grid.get(`${period}:${day}`) ?? [];
                  return (
                    <td key={day}>
                      {items.map((it, i) => (
                        <div key={i} className="tkb-slot-card">
                          <strong>{it.maMH}</strong> ({it.nhomLop})<br />
                          <span className="text-muted">{it.phong}</span>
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
    </ModalFrame>
  );
}
