import { toCourseId, toGroupId, toKetquaId } from '../../../shared/parsers.ts';
import type {
  ClassGroup,
  Course,
  CourseDataset,
  CourseId,
  GroupId,
  HistoryEntry,
  KetquaId,
  RegisterResult,
  RegistrationRecord
} from '../../../shared/types.ts';
import { normalizeText } from '../../core/utils.ts';
import { findScheduleConflict, type GroupLookupEntry } from './schedule.ts';

export const STORAGE_KEY = 'dkmh_hk262_d2_state_v1';
export const MAX_CREDITS = 24;
export const PAGE_SIZE = 50;

export interface DkmhSnapshot {
  dataset: CourseDataset | null;
  courseById: ReadonlyMap<CourseId, Course>;
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  registrations: readonly RegistrationRecord[];
  history: readonly HistoryEntry[];
  confirmed: boolean;
  nextKetquaId: KetquaId;
}

function readInitialPersisted(): Pick<DkmhSnapshot, 'registrations' | 'history' | 'confirmed' | 'nextKetquaId'> {
  const fallback = {
    registrations: [] as RegistrationRecord[],
    history: [] as HistoryEntry[],
    confirmed: false,
    nextKetquaId: 900001 as KetquaId
  };
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    return {
      registrations: parseSavedRegistrations(saved.registrations),
      history: parseSavedHistory(saved.history),
      confirmed: Boolean(saved.confirmed),
      nextKetquaId: toKetquaId(saved.nextKetquaId) ?? fallback.nextKetquaId
    };
  } catch {
    return fallback;
  }
}

let snapshot: DkmhSnapshot = {
  dataset: null,
  courseById: new Map(),
  groupById: new Map(),
  ...readInitialPersisted()
};

const listeners = new Set<() => void>();

function emit(next: Partial<DkmhSnapshot>): void {
  snapshot = { ...snapshot, ...next };
  for (const listener of listeners) listener();
}

export function subscribeDkmh(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDkmhSnapshot(): DkmhSnapshot {
  return snapshot;
}

function parseSavedRegistrations(raw: unknown): RegistrationRecord[] {
  if (!Array.isArray(raw)) return [];
  const list: RegistrationRecord[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const r = item as Record<string, unknown>;
    const ketquaId = toKetquaId(r.ketquaId);
    const monHocId = toCourseId(r.monHocId);
    const nlmhId = toGroupId(r.nlmhId);
    if (ketquaId === null || monHocId === null || nlmhId === null) continue;
    list.push({
      ketquaId,
      monHocId,
      nlmhId,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : ''
    });
  }
  return list;
}

function parseSavedHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map(h => ({
      time: String(h.time ?? ''),
      action: String(h.action ?? ''),
      maMH: String(h.maMH ?? ''),
      tenMH: String(h.tenMH ?? ''),
      nhomLop: String(h.nhomLop ?? ''),
      detail: String(h.detail ?? '')
    }));
}

export function loadPersistedState(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const nextKetquaId = toKetquaId(saved.nextKetquaId) ?? snapshot.nextKetquaId;
    emit({
      registrations: parseSavedRegistrations(saved.registrations),
      history: parseSavedHistory(saved.history),
      confirmed: Boolean(saved.confirmed),
      nextKetquaId
    });
  } catch (e) {
    console.warn('Could not restore saved state:', e);
  }
}

function persistState(next: DkmhSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      registrations: next.registrations,
      history: next.history,
      confirmed: next.confirmed,
      nextKetquaId: next.nextKetquaId
    }));
  } catch {
    // Ignore storage write errors in non-browser or restricted environments
  }
}

function prependHistory(
  history: readonly HistoryEntry[],
  action: string,
  course: Course | null | undefined,
  group: ClassGroup | null | undefined,
  detail: string
): HistoryEntry[] {
  const entry: HistoryEntry = {
    time: new Date().toLocaleString('vi-VN'),
    action,
    maMH: course?.maMH ?? '',
    tenMH: course?.tenMH ?? '',
    nhomLop: group?.nhomLop ?? '',
    detail
  };
  return [entry, ...history].slice(0, 100);
}

export function indexDataset(data: CourseDataset): { totalCourses: number; totalGroups: number } {
  const courseById = new Map<CourseId, Course>();
  const groupById = new Map<GroupId, GroupLookupEntry>();
  let totalGroups = 0;

  for (const course of data.courses) {
    courseById.set(course.monHocId, course);
    for (const grp of course.classGroups) {
      groupById.set(grp.nlmhId, { course, group: grp });
      totalGroups++;
    }
  }
  emit({ dataset: data, courseById, groupById });
  return { totalCourses: data.courses.length, totalGroups };
}

export function isCourseRegistered(monHocId: CourseId, registrations: readonly RegistrationRecord[] = snapshot.registrations): boolean {
  return registrations.some(r => r.monHocId === monHocId);
}

export function hasAvailableSlot(course: Course): boolean {
  return course.classGroups.some(g => {
    if (g.daDangKy !== null && g.siSoToiDa !== null) {
      return g.daDangKy < g.siSoToiDa;
    }
    return true;
  });
}

export function filterCourseList(courses: readonly Course[], rawQuery: string, availOnly: boolean): Course[] {
  const query = normalizeText(rawQuery);
  return courses.filter(c => {
    if (availOnly && !hasAvailableSlot(c)) return false;
    if (!query) return true;
    return normalizeText(c.maMH).includes(query) || normalizeText(c.tenMH).includes(query);
  });
}

export function getEffectiveRegisteredCount(group: ClassGroup, registrations: readonly RegistrationRecord[] = snapshot.registrations): number {
  const base = group.daDangKy ?? 0;
  const added = registrations.some(r => r.nlmhId === group.nlmhId) ? 1 : 0;
  return base + added;
}

export function getTotalCredits(
  registrations: readonly RegistrationRecord[] = snapshot.registrations,
  courseById: ReadonlyMap<CourseId, Course> = snapshot.courseById
): number {
  return registrations.reduce((sum, r) => {
    const c = courseById.get(r.monHocId);
    return sum + (c ? parseFloat(c.soTinChi) || 0 : 0);
  }, 0);
}

export function registerGroup(nlmhId: GroupId, monHocId: CourseId, checkConflict: boolean): RegisterResult {
  const entry = snapshot.groupById.get(nlmhId);
  if (!entry) return { ok: false, reason: 'NOT_FOUND' };
  const { course, group } = entry;

  if (isCourseRegistered(monHocId)) {
    return { ok: false, reason: 'DUPLICATE_COURSE', course };
  }
  const currentCredits = getTotalCredits();
  const courseCredits = parseFloat(course.soTinChi) || 0;
  if (currentCredits + courseCredits > MAX_CREDITS) {
    return { ok: false, reason: 'MAX_CREDITS', currentCredits };
  }
  if (group.siSoToiDa !== null && getEffectiveRegisteredCount(group) >= group.siSoToiDa) {
    return { ok: false, reason: 'FULL', group };
  }
  if (checkConflict) {
    const conflict = findScheduleConflict(snapshot.registrations, snapshot.groupById, group);
    if (conflict) return { ok: false, reason: 'CONFLICT', conflict };
  }

  const ketquaId = snapshot.nextKetquaId;
  const nextKetquaId = (ketquaId + 1) as KetquaId;
  const registrations: RegistrationRecord[] = [
    ...snapshot.registrations,
    { ketquaId, monHocId, nlmhId, createdAt: new Date().toISOString() }
  ];
  const history = prependHistory(snapshot.history, 'Đăng ký', course, group, `Đăng ký nhóm ${group.nhomLop} (${course.soTinChi} TC)`);
  emit({ registrations, history, confirmed: false, nextKetquaId });
  persistState(snapshot);
  return { ok: true, course, group };
}

export function switchGroup(ketquaId: KetquaId, nlmhId: GroupId, checkConflict: boolean): RegisterResult {
  const reg = snapshot.registrations.find(r => r.ketquaId === ketquaId);
  const entry = snapshot.groupById.get(nlmhId);
  if (!reg || !entry) return { ok: false, reason: 'NOT_FOUND' };
  const { course, group } = entry;

  if (checkConflict) {
    const conflict = findScheduleConflict(snapshot.registrations, snapshot.groupById, group, ketquaId);
    if (conflict) return { ok: false, reason: 'CONFLICT', conflict };
  }

  const oldGroup = snapshot.groupById.get(reg.nlmhId)?.group;
  const registrations = snapshot.registrations.map(r => (r.ketquaId === ketquaId ? { ...r, nlmhId } : r));
  const history = prependHistory(snapshot.history, 'Đổi nhóm', course, group, `Đổi từ ${oldGroup?.nhomLop ?? '?'} sang ${group.nhomLop}`);
  emit({ registrations, history, confirmed: false });
  persistState(snapshot);
  return { ok: true, course, group };
}

export function cancelRegistration(ketquaId: KetquaId): boolean {
  const reg = snapshot.registrations.find(r => r.ketquaId === ketquaId);
  if (!reg) return false;
  const entry = snapshot.groupById.get(reg.nlmhId);
  const registrations = snapshot.registrations.filter(r => r.ketquaId !== ketquaId);
  const history = prependHistory(snapshot.history, 'Hủy ĐK', entry?.course, entry?.group, `Hủy đăng ký nhóm ${entry?.group.nhomLop ?? ''}`);
  emit({ registrations, history, confirmed: false });
  persistState(snapshot);
  return true;
}

export function confirmRegistrations(): boolean {
  if (snapshot.registrations.length === 0) return false;
  const history = prependHistory(snapshot.history, 'Xác nhận', null, null, `Xác nhận ${snapshot.registrations.length} môn (${getTotalCredits()} TC)`);
  emit({ confirmed: true, history });
  persistState(snapshot);
  return true;
}

export function resetDemoState(): void {
  emit({ registrations: [], history: [], confirmed: false });
  persistState(snapshot);
}
