import { normalizeSearchText } from './parsers.ts';
import type {
  ClassGroup,
  Course,
  GroupId,
  KetquaId,
  RegistrationRecord,
  ScheduleConflict,
  ScheduleSlot
} from './types.ts';

export interface GroupLookupEntry {
  course: Course;
  group: ClassGroup;
}

export function parseDay(thuStr: string): number | null {
  const m = String(thuStr || '').match(/(\d)/);
  if (m && m[1]) return Number(m[1]);
  if (normalizeSearchText(thuStr).includes('cn')) return 8;
  return null;
}

export function parsePeriodsMask(tietStr: string): number {
  let mask = 0;
  const tokens = String(tietStr || '').trim().split(/\s+/);
  for (const t of tokens) {
    if (!/^\d+$/.test(t)) continue;
    const p = Number(t);
    if (p >= 1 && p <= 30) mask |= 1 << p;
  }
  return mask;
}

export function parsePeriodsList(tietStr: string): number[] {
  const list: number[] = [];
  const tokens = String(tietStr || '').trim().split(/\s+/);
  for (const t of tokens) {
    if (/^\d+$/.test(t)) list.push(Number(t));
  }
  return list;
}

export function parseWeeksMask(tuanStr: string): bigint {
  let mask = 0n;
  const s = String(tuanStr || '').trim();
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '-' && s[i] !== ' ') mask |= 1n << BigInt(i);
  }
  return mask;
}

export function schedulesConflict(schedA: ScheduleSlot, schedB: ScheduleSlot): boolean {
  const dayA = parseDay(schedA.thu);
  const dayB = parseDay(schedB.thu);
  if (!dayA || !dayB || dayA !== dayB) return false;

  const periodsA = parsePeriodsMask(schedA.tiet);
  const periodsB = parsePeriodsMask(schedB.tiet);
  if ((periodsA & periodsB) === 0) return false;

  const weeksA = parseWeeksMask(schedA.tuanHoc);
  const weeksB = parseWeeksMask(schedB.tuanHoc);
  if (weeksA === 0n || weeksB === 0n) return true;
  return (weeksA & weeksB) !== 0n;
}

export function matchGroupSchedules(
  candidateSchedules: readonly ScheduleSlot[],
  existingSchedules: readonly ScheduleSlot[]
): ScheduleSlot | null {
  for (const sNew of candidateSchedules) {
    for (const sOld of existingSchedules) {
      if (schedulesConflict(sNew, sOld)) return sNew;
    }
  }
  return null;
}

export function findScheduleConflict(
  registrations: readonly RegistrationRecord[],
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>,
  candidateGroup: ClassGroup,
  ignoreKetquaId: KetquaId | null = null
): ScheduleConflict | null {
  for (const reg of registrations) {
    if (ignoreKetquaId !== null && reg.ketquaId === ignoreKetquaId) continue;
    const entry = groupById.get(reg.nlmhId);
    if (!entry) continue;
    const hit = matchGroupSchedules(candidateGroup.schedules, entry.group.schedules);
    if (hit) {
      return {
        conflictCourse: {
          monHocId: entry.course.monHocId,
          maMH: entry.course.maMH,
          tenMH: entry.course.tenMH
        },
        conflictGroup: {
          nlmhId: entry.group.nlmhId,
          nhomLop: entry.group.nhomLop
        },
        slot: hit
      };
    }
  }
  return null;
}
