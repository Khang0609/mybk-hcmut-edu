import { normalizeText } from '../../core/utils.js';
import { findScheduleConflict } from './schedule.js';

export const STORAGE_KEY = 'dkmh_hk262_d2_state_v1';
export const MAX_CREDITS = 24;
export const PAGE_SIZE = 50;

export const state = {
  dataset: null,
  courseById: new Map(),
  groupById: new Map(),
  filteredCourses: [],
  expandedCourseIds: new Set(),
  currentPage: 1,
  registrations: [],
  history: [],
  confirmed: false,
  nextKetquaId: 900001
};

export function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.registrations)) state.registrations = saved.registrations;
    if (Array.isArray(saved.history)) state.history = saved.history;
    state.confirmed = Boolean(saved.confirmed);
    if (typeof saved.nextKetquaId === 'number') state.nextKetquaId = saved.nextKetquaId;
  } catch (e) {
    console.warn('Could not restore saved state:', e);
  }
}

export function savePersistedState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    registrations: state.registrations,
    history: state.history,
    confirmed: state.confirmed,
    nextKetquaId: state.nextKetquaId
  }));
}

export function addHistory(action, course, group, detail) {
  state.history.unshift({
    time: new Date().toLocaleString('vi-VN'),
    action,
    maMH: course?.maMH || '',
    tenMH: course?.tenMH || '',
    nhomLop: group?.nhomLop || '',
    detail
  });
  if (state.history.length > 100) state.history.length = 100;
}

export function indexDataset(data) {
  state.dataset = data;
  state.courseById.clear();
  state.groupById.clear();

  let totalGroups = 0;
  let syntheticId = 90000000;
  for (const course of data.courses || []) {
    state.courseById.set(course.monHocId, course);
    for (const grp of course.classGroups || []) {
      if (grp.nlmhId === null || grp.nlmhId === undefined) {
        grp.nlmhId = syntheticId++;
      }
      state.groupById.set(grp.nlmhId, { course, group: grp });
      totalGroups++;
    }
  }
  return { totalCourses: (data.courses || []).length, totalGroups };
}

export function isCourseRegistered(monHocId) {
  return state.registrations.some(r => r.monHocId === monHocId);
}

export function hasAvailableSlot(course) {
  return (course.classGroups || []).some(g => {
    if (typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number') {
      return g.daDangKy < g.siSoToiDa;
    }
    return true;
  });
}

export function filterCourses(rawQuery, availOnly) {
  if (!state.dataset) return;
  const query = normalizeText(rawQuery);
  state.filteredCourses = (state.dataset.courses || []).filter(c => {
    if (availOnly && !hasAvailableSlot(c)) return false;
    if (!query) return true;
    return normalizeText(c.maMH).includes(query) || normalizeText(c.tenMH).includes(query);
  });
  state.currentPage = 1;
}

export function getEffectiveRegisteredCount(group) {
  const base = typeof group.daDangKy === 'number' ? group.daDangKy : 0;
  const added = state.registrations.some(r => r.nlmhId === group.nlmhId) ? 1 : 0;
  return base + added;
}

export function getTotalCredits() {
  return state.registrations.reduce((sum, r) => {
    const c = state.courseById.get(r.monHocId);
    return sum + (c ? parseFloat(c.soTinChi) || 0 : 0);
  }, 0);
}

export function registerGroup(nlmhId, monHocId, checkConflict) {
  const entry = state.groupById.get(nlmhId);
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
  if (typeof group.siSoToiDa === 'number' && getEffectiveRegisteredCount(group) >= group.siSoToiDa) {
    return { ok: false, reason: 'FULL', group };
  }
  if (checkConflict) {
    const conflict = findScheduleConflict(state.registrations, state.groupById, group);
    if (conflict) return { ok: false, reason: 'CONFLICT', conflict };
  }

  const ketquaId = state.nextKetquaId++;
  state.registrations.push({ ketquaId, monHocId, nlmhId, createdAt: new Date().toISOString() });
  state.confirmed = false;
  addHistory('Đăng ký', course, group, `Đăng ký nhóm ${group.nhomLop} (${course.soTinChi} TC)`);
  savePersistedState();
  return { ok: true, course, group };
}

export function switchGroup(ketquaId, nlmhId, checkConflict) {
  const reg = state.registrations.find(r => r.ketquaId === ketquaId);
  const entry = state.groupById.get(nlmhId);
  if (!reg || !entry) return { ok: false, reason: 'NOT_FOUND' };
  const { course, group } = entry;

  if (checkConflict) {
    const conflict = findScheduleConflict(state.registrations, state.groupById, group, ketquaId);
    if (conflict) return { ok: false, reason: 'CONFLICT', conflict };
  }

  const oldGroup = state.groupById.get(reg.nlmhId)?.group;
  reg.nlmhId = nlmhId;
  state.confirmed = false;
  addHistory('Đổi nhóm', course, group, `Đổi từ ${oldGroup?.nhomLop || '?'} sang ${group.nhomLop}`);
  savePersistedState();
  return { ok: true, course, group };
}

export function cancelRegistration(ketquaId) {
  const idx = state.registrations.findIndex(r => r.ketquaId === ketquaId);
  if (idx === -1) return false;
  const reg = state.registrations[idx];
  const entry = state.groupById.get(reg.nlmhId);
  state.registrations.splice(idx, 1);
  state.confirmed = false;
  addHistory('Hủy ĐK', entry?.course, entry?.group, `Hủy đăng ký nhóm ${entry?.group?.nhomLop || ''}`);
  savePersistedState();
  return true;
}

export function confirmRegistrations() {
  if (state.registrations.length === 0) return false;
  state.confirmed = true;
  addHistory('Xác nhận', null, null, `Xác nhận ${state.registrations.length} môn (${getTotalCredits()} TC)`);
  savePersistedState();
  return true;
}

export function resetDemoState() {
  state.registrations = [];
  state.history = [];
  state.confirmed = false;
  savePersistedState();
}
