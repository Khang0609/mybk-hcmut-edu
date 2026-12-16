import { useMemo } from 'react';
import { parseDay, parsePeriodsList, type GroupLookupEntry } from '../../../shared/schedule.ts';
import type { GroupId, RegistrationRecord } from '../../../shared/types.ts';

const TIMETABLE_DAYS = [2, 3, 4, 5, 6, 7] as const;

interface TimetableCell {
  maMH: string;
  nhomLop: string;
  phong: string;
  cs: string;
}

function formatCampus(cs: string): string {
  if (!cs) return '';
  return /^\d+$/.test(cs) ? `CS${cs}` : cs;
}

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
      for (const p of parsePeriodsList(s.tiet)) {
        const key = `${p}:${day}`;
        const list = grid.get(key) ?? [];
        list.push({ maMH: entry.course.maMH, nhomLop: entry.group.nhomLop, phong: s.phong, cs: s.cs });
        grid.set(key, list);
      }
    }
  }
  return grid;
}

export function TimetableGrid({
  registrations,
  groupById,
  showCampus = false
}: {
  registrations: readonly RegistrationRecord[];
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  showCampus?: boolean;
}) {
  const grid = useMemo(() => buildTimetableGrid(registrations, groupById), [registrations, groupById]);

  return (
    <table className="w-full min-w-180 border-collapse text-left text-xs">
      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
        <tr>
          <th className="w-16 border border-slate-200 px-2.5 py-2">Tiết</th>
          {TIMETABLE_DAYS.map(d => (
            <th key={d} className="border border-slate-200 px-2.5 py-2">Thứ {d}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 16 }, (_, idx) => {
          const period = idx + 1;
          return (
            <tr key={period}>
              <td className="border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">Tiết {period}</td>
              {TIMETABLE_DAYS.map(day => {
                const items = grid.get(`${period}:${day}`) ?? [];
                return (
                  <td key={day} className="border border-slate-200 p-1 align-top">
                    {items.map((it, i) => (
                      <div key={i} className="mb-1 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-900 last:mb-0">
                        <strong>{it.maMH}</strong> ({it.nhomLop})
                        <br />
                        <span className="text-slate-500">
                          {it.phong}
                          {showCampus && it.cs ? ` • ${formatCampus(it.cs)}` : ''}
                        </span>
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
  );
}
