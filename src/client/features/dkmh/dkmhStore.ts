import type { GroupLookupEntry } from '../../../shared/schedule.ts';
import type {
  Course,
  CourseId,
  DkmhCatalogPage,
  DkmhStateDto,
  GroupId,
  HistoryEntry,
  KetquaId,
  RegistrationRecord,
  StudentId
} from '../../../shared/types.ts';
import {
  deleteDkmhRegistration,
  fetchDkmhCatalog,
  fetchDkmhState,
  postDkmhConfirm,
  postDkmhRegister,
  postDkmhReset,
  postDkmhSwitch,
  type ApiResult
} from '../../core/apiClient.ts';

export const MAX_CREDITS = 24;
export const PAGE_SIZE = 50;

export interface CatalogQuery {
  q: string;
  availOnly: boolean;
  page: number;
}

export interface DkmhSnapshot {
  catalog: DkmhCatalogPage | null;
  catalogLoading: boolean;
  catalogError: string | null;
  lastQuery: CatalogQuery;
  registrations: readonly RegistrationRecord[];
  registeredCourses: readonly Course[];
  courseById: ReadonlyMap<CourseId, Course>;
  groupById: ReadonlyMap<GroupId, GroupLookupEntry>;
  history: readonly HistoryEntry[];
  confirmed: boolean;
  stateLoadedFor: StudentId | null;
  stateLoading: boolean;
  stateError: string | null;
}

const INITIAL_QUERY: CatalogQuery = { q: '', availOnly: false, page: 1 };

function createInitialSnapshot(): DkmhSnapshot {
  return {
    catalog: null,
    catalogLoading: false,
    catalogError: null,
    lastQuery: INITIAL_QUERY,
    registrations: [],
    registeredCourses: [],
    courseById: new Map(),
    groupById: new Map(),
    history: [],
    confirmed: false,
    stateLoadedFor: null,
    stateLoading: false,
    stateError: null
  };
}

let snapshot: DkmhSnapshot = createInitialSnapshot();
const listeners = new Set<() => void>();
let stateAbort: AbortController | null = null;
let catalogAbort: AbortController | null = null;

function buildLookupMaps(registeredCourses: readonly Course[], catalogCourses: readonly Course[]) {
  const courseById = new Map<CourseId, Course>();
  const groupById = new Map<GroupId, GroupLookupEntry>();
  for (const list of [registeredCourses, catalogCourses]) {
    for (const course of list) {
      courseById.set(course.monHocId, course);
      for (const group of course.classGroups) {
        groupById.set(group.nlmhId, { course, group });
      }
    }
  }
  return { courseById, groupById };
}

function emit(patch: Partial<DkmhSnapshot>): void {
  const next = { ...snapshot, ...patch };
  if ('registeredCourses' in patch || 'catalog' in patch) {
    const maps = buildLookupMaps(next.registeredCourses, next.catalog?.courses ?? []);
    next.courseById = maps.courseById;
    next.groupById = maps.groupById;
  }
  snapshot = next;
  for (const listener of listeners) listener();
}

export function subscribeDkmh(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDkmhSnapshot(): DkmhSnapshot {
  return snapshot;
}

export function resetDkmhStore(): void {
  stateAbort?.abort();
  catalogAbort?.abort();
  snapshot = createInitialSnapshot();
  for (const listener of listeners) listener();
}

export function isCourseRegistered(
  monHocId: CourseId,
  registrations: readonly RegistrationRecord[] = snapshot.registrations
): boolean {
  return registrations.some(r => r.monHocId === monHocId);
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

function applyStudentState(studentId: StudentId, dto: DkmhStateDto): void {
  emit({
    registrations: dto.registrations,
    registeredCourses: dto.registeredCourses,
    history: dto.history,
    confirmed: dto.confirmed,
    stateLoadedFor: studentId,
    stateLoading: false,
    stateError: null
  });
}

export async function loadDkmhState(studentId: StudentId, force = false): Promise<void> {
  if (!force && snapshot.stateLoadedFor === studentId && snapshot.stateError === null) return;
  stateAbort?.abort();
  const controller = new AbortController();
  stateAbort = controller;

  const isNewStudent = snapshot.stateLoadedFor !== null && snapshot.stateLoadedFor !== studentId;
  emit(
    isNewStudent
      ? { registrations: [], registeredCourses: [], history: [], confirmed: false, stateLoadedFor: null, stateLoading: true, stateError: null }
      : { stateLoading: true, stateError: null }
  );

  const res = await fetchDkmhState(studentId, controller.signal);
  if (controller.signal.aborted) return;
  if (res.ok) {
    applyStudentState(studentId, res.data);
  } else {
    emit({ stateLoading: false, stateLoadedFor: studentId, stateError: res.message });
  }
}

export async function loadDkmhCatalog(query: CatalogQuery, force = false): Promise<void> {
  const sameQuery =
    snapshot.catalog !== null &&
    snapshot.lastQuery.q === query.q &&
    snapshot.lastQuery.availOnly === query.availOnly &&
    snapshot.lastQuery.page === query.page;
  if (!force && sameQuery && snapshot.catalogError === null) return;

  catalogAbort?.abort();
  const controller = new AbortController();
  catalogAbort = controller;
  emit({ catalogLoading: true, catalogError: null, lastQuery: query });

  const res = await fetchDkmhCatalog({ ...query, pageSize: PAGE_SIZE }, controller.signal);
  if (controller.signal.aborted) return;
  if (res.ok) {
    emit({ catalog: res.data, catalogLoading: false, catalogError: null });
  } else {
    emit({ catalogLoading: false, catalogError: res.message });
  }
}

async function refreshAfterMutation(studentId: StudentId): Promise<void> {
  await Promise.all([loadDkmhState(studentId, true), loadDkmhCatalog(snapshot.lastQuery, true)]);
}

export async function registerGroup(
  studentId: StudentId,
  nlmhId: GroupId,
  checkConflict: boolean
): Promise<ApiResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>> {
  const res = await postDkmhRegister(studentId, nlmhId, checkConflict);
  if (res.ok) await refreshAfterMutation(studentId);
  return res;
}

export async function switchGroup(
  studentId: StudentId,
  ketquaId: KetquaId,
  nlmhId: GroupId,
  checkConflict: boolean
): Promise<ApiResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>> {
  const res = await postDkmhSwitch(studentId, ketquaId, nlmhId, checkConflict);
  if (res.ok) await refreshAfterMutation(studentId);
  return res;
}

export async function cancelRegistration(
  studentId: StudentId,
  ketquaId: KetquaId
): Promise<ApiResult<{ ketquaId: KetquaId; maMH: string }>> {
  const res = await deleteDkmhRegistration(studentId, ketquaId);
  if (res.ok) await refreshAfterMutation(studentId);
  return res;
}

export async function confirmRegistrations(
  studentId: StudentId
): Promise<ApiResult<{ count: number; totalCredits: number }>> {
  const res = await postDkmhConfirm(studentId);
  if (res.ok) await loadDkmhState(studentId, true);
  return res;
}

export async function resetDemoState(studentId: StudentId): Promise<ApiResult<{ reset: true }>> {
  const res = await postDkmhReset(studentId);
  if (res.ok) await refreshAfterMutation(studentId);
  return res;
}
