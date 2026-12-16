import type {
  ClassGroup,
  Course,
  GroupId,
  KetquaId,
  RegistrationRecord,
  ScheduleConflict,
  ScheduleSlot
} from '../../../shared/types.ts';
import { normalizeText } from '../../core/utils.ts';

export interface GroupLookupEntry {
  course: Course;
  group: ClassGroup;
}

export function parseDay(thuStr: string): number | null {
  const m = String(thuStr || '').match(/(\d)/);
  if (m && m[1]) return Number(m[1]);
  if (normalizeText(thuStr).includes('cn')) return 8;
  return null;
}

export function parsePeriods(tietStr: string): Set<number> {
  const set = new Set<number>();
  const tokens = String(tietStr || '').trim().split(/\s+/);
  for (const t of tokens) {
    if (/^\d+$/.test(t)) set.add(Number(t));
  }
  return set;
}

export function parseWeeks(tuanStr: string): Set<number> {
  const set = new Set<number>();
  const s = String(tuanStr || '').trim();
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '-' && s[i] !== ' ') set.add(i);
  }
  return set;
}

function hasSetOverlap(setA: Set<number>, setB: Set<number>): boolean {
  for (const item of setA) {
    if (setB.has(item)) return true;
  }
  return false;
}

export function schedulesConflict(schedA: ScheduleSlot, schedB: ScheduleSlot): boolean {
  const dayA = parseDay(schedA.thu);
  const dayB = parseDay(schedB.thu);
  if (!dayA || !dayB || dayA !== dayB) return false;

  if (!hasSetOverlap(parsePeriods(schedA.tiet), parsePeriods(schedB.tiet))) {
    return false;
  }

  const weeksA = parseWeeks(schedA.tuanHoc);
  const weeksB = parseWeeks(schedB.tuanHoc);
  if (weeksA.size === 0 || weeksB.size === 0) return true;
  return hasSetOverlap(weeksA, weeksB);
}

function matchGroupSchedules(candidateSchedules: ScheduleSlot[], existingSchedules: ScheduleSlot[]): ScheduleSlot | null {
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
      return { conflictCourse: entry.course, conflictGroup: entry.group, slot: hit };
    }
  }
  return null;
}
