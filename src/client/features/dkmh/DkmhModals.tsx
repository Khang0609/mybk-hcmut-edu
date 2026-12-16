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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h4 className="text-sm font-semibold text-slate-900"><i className={`fa ${titleIcon} mr-1.5 text-blue-700`} /> {titleText}</h4>
          <button type="button" className="cursor-pointer text-lg leading-none text-slate-400 hover:text-slate-700" onClick={onClose}>&times;</button>
        </div>
        <div className="overflow-auto p-4">{children}</div>
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-2.5">
          <button type="button" className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100" onClick={onClose}>
            Đóng
          </button>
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
      <p className="mb-3 text-sm text-slate-700">Môn học: <strong>{course.maMH} - {course.tenMH}</strong> ({course.soTinChi} TC)</p>
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th className="px-2.5 py-2">Nhóm lớp</th><th className="px-2.5 py-2">Số SV tối đa</th><th className="px-2.5 py-2">Đã ĐK</th>
            <th className="px-2.5 py-2">Ngôn ngữ</th><th className="px-2.5 py-2">Lịch học (Thứ / Tiết / Phòng)</th><th className="px-2.5 py-2">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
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
    <tr className={isCurrent ? 'bg-blue-50/50' : ''}>
      <td className="px-2.5 py-2">
        <strong>{group.nhomLop}</strong>{' '}
        {isCurrent ? <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">Hiện tại</span> : null}
      </td>
      <td className="px-2.5 py-2">{maxCount}</td>
      <td className="px-2.5 py-2">{effCount}</td>
      <td className="px-2.5 py-2">{group.ngonNgu || '-'}</td>
      <td className="px-2.5 py-2">
        {group.schedules.length === 0 ? (
          <span className="text-slate-400">Chưa xếp lịch</span>
        ) : (
          group.schedules.map((s, idx) => (
            <div key={idx}>{s.thu} | Tiết {s.tiet.replace(/[-\s]+/g, ' ').trim()} | {s.phong}</div>
          ))
        )}
      </td>
      <td className="px-2.5 py-2">
        {isCurrent ? (
          <span className="text-slate-400">Đang chọn</span>
        ) : (
          <button
            type="button"
            className="cursor-pointer rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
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
        <p className="text-sm text-slate-500">Chưa có thao tác đăng ký nào được ghi nhận.</p>
      ) : (
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-2.5 py-2">#</th><th className="px-2.5 py-2">Thời gian</th><th className="px-2.5 py-2">Thao tác</th>
              <th className="px-2.5 py-2">Mã MH</th><th className="px-2.5 py-2">Nhóm</th><th className="px-2.5 py-2">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {history.map((h, i) => (
              <tr key={i}>
                <td className="px-2.5 py-2">{i + 1}</td>
                <td className="px-2.5 py-2">{h.time}</td>
                <td className="px-2.5 py-2"><span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">{h.action}</span></td>
                <td className="px-2.5 py-2 font-semibold">{h.maMH}</td>
                <td className="px-2.5 py-2">{h.nhomLop}</td>
                <td className="px-2.5 py-2">{h.detail}</td>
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
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th className="w-16 border border-slate-200 px-2 py-2">Tiết</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 2</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 3</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 4</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 5</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 6</th>
            <th className="border border-slate-200 px-2 py-2">Thứ 7</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 16 }, (_, idx) => {
            const period = idx + 1;
            return (
              <tr key={period}>
                <td className="border border-slate-200 bg-slate-50 px-2 py-1.5 font-semibold">Tiết {period}</td>
                {TIMETABLE_DAYS.map(day => {
                  const items = grid.get(`${period}:${day}`) ?? [];
                  return (
                    <td key={day} className="border border-slate-200 p-1 align-top">
                      {items.map((it, i) => (
                        <div key={i} className="mb-1 rounded bg-blue-50 px-1.5 py-1 text-[11px] text-blue-900 last:mb-0">
                          <strong>{it.maMH}</strong> ({it.nhomLop})<br />
                          <span className="text-slate-500">{it.phong}</span>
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
