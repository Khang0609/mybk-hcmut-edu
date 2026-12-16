import { normalizeText } from '../../core/utils.js';

export function parseDay(thuStr) {
  const m = String(thuStr || '').match(/(\d)/);
  if (m) return Number(m[1]);
  if (normalizeText(thuStr).includes('cn')) return 8;
  return null;
}

export function parsePeriods(tietStr) {
  const set = new Set();
  const tokens = String(tietStr || '').trim().split(/\s+/);
  for (const t of tokens) {
    if (/^\d+$/.test(t)) set.add(Number(t));
  }
  return set;
}

export function parseWeeks(tuanStr) {
  const set = new Set();
  const s = String(tuanStr || '').trim();
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '-' && s[i] !== ' ') set.add(i);
  }
  return set;
}

function hasSetOverlap(setA, setB) {
  for (const item of setA) {
    if (setB.has(item)) return true;
  }
  return false;
}

export function schedulesConflict(schedA, schedB) {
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

export function findScheduleConflict(registrations, groupById, candidateGroup, ignoreKetquaId = null) {
  for (const reg of registrations) {
    if (ignoreKetquaId && reg.ketquaId === ignoreKetquaId) continue;
    const entry = groupById.get(reg.nlmhId);
    if (!entry) continue;
    const hit = matchGroupSchedules(candidateGroup.schedules || [], entry.group.schedules || []);
    if (hit) {
      return { conflictCourse: entry.course, conflictGroup: entry.group, slot: hit };
    }
  }
  return null;
}

function matchGroupSchedules(candidateSchedules, existingSchedules) {
  for (const sNew of candidateSchedules) {
    for (const sOld of existingSchedules) {
      if (schedulesConflict(sNew, sOld)) return sNew;
    }
  }
  return null;
}
