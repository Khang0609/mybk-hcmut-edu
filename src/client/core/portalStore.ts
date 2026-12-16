import { useEffect, useSyncExternalStore } from 'react';
import type {
  ExamScheduleDto,
  GradesOverviewDto,
  ServiceRequestDto,
  StudentId,
  StudentProfileData,
  TuitionRecordDto
} from '../../shared/types.ts';
import {
  deleteServiceRequest,
  fetchExamSchedule,
  fetchGradesOverview,
  fetchProfile,
  fetchServiceRequests,
  fetchTuitionInvoices,
  patchProfileContact,
  postServiceRequest,
  type ApiResult
} from './apiClient.ts';

export interface PortalSlices {
  profile: StudentProfileData | null;
  exams: ExamScheduleDto[] | null;
  grades: GradesOverviewDto | null;
  invoices: TuitionRecordDto[] | null;
  requests: ServiceRequestDto[] | null;
}

type SliceKey = keyof PortalSlices;

interface SliceMeta {
  loading: boolean;
  loadedFor: StudentId | null;
  error: string | null;
}

export interface PortalStoreState extends PortalSlices {
  meta: Record<SliceKey, SliceMeta>;
}

const emptyMeta = (): SliceMeta => ({ loading: false, loadedFor: null, error: null });

function createInitialState(): PortalStoreState {
  return {
    profile: null,
    exams: null,
    grades: null,
    invoices: null,
    requests: null,
    meta: {
      profile: emptyMeta(),
      exams: emptyMeta(),
      grades: emptyMeta(),
      invoices: emptyMeta(),
      requests: emptyMeta()
    }
  };
}

let state: PortalStoreState = createInitialState();
const listeners = new Set<() => void>();
const activeControllers = new Map<SliceKey, AbortController>();

function emit(next: PortalStoreState): void {
  state = next;
  for (const l of listeners) l();
}

function patchSlice<K extends SliceKey>(key: K, data: PortalSlices[K], metaPatch: Partial<SliceMeta>): void {
  emit({
    ...state,
    [key]: data,
    meta: {
      ...state.meta,
      [key]: { ...state.meta[key], ...metaPatch }
    }
  });
}

function patchMeta(key: SliceKey, metaPatch: Partial<SliceMeta>): void {
  emit({
    ...state,
    meta: {
      ...state.meta,
      [key]: { ...state.meta[key], ...metaPatch }
    }
  });
}

async function fetchSliceData(key: SliceKey, studentId: StudentId, signal: AbortSignal): Promise<ApiResult<PortalSlices[SliceKey]>> {
  if (key === 'profile') return fetchProfile(studentId, signal);
  if (key === 'exams') {
    const res = await fetchExamSchedule(studentId, signal);
    return res.ok ? { ok: true, data: res.data.exams } : res;
  }
  if (key === 'grades') return fetchGradesOverview(studentId, signal);
  if (key === 'invoices') {
    const res = await fetchTuitionInvoices(studentId, signal);
    return res.ok ? { ok: true, data: res.data.invoices } : res;
  }
  const res = await fetchServiceRequests(studentId, signal);
  return res.ok ? { ok: true, data: res.data.requests } : res;
}

async function loadSlice(key: SliceKey, studentId: StudentId): Promise<void> {
  const currentMeta = state.meta[key];
  if (currentMeta.loadedFor === studentId && currentMeta.error === null) return;

  activeControllers.get(key)?.abort();
  const controller = new AbortController();
  activeControllers.set(key, controller);

  if (currentMeta.loadedFor !== null && currentMeta.loadedFor !== studentId) {
    patchSlice(key, null, { loading: true, error: null, loadedFor: null });
  } else {
    patchMeta(key, { loading: true, error: null });
  }

  const res = await fetchSliceData(key, studentId, controller.signal);
  if (controller.signal.aborted) return;

  if (res.ok) {
    patchSlice(key, res.data, { loading: false, loadedFor: studentId, error: null });
  } else {
    patchSlice(key, null, { loading: false, loadedFor: studentId, error: res.message });
  }
}

export function resetPortalStore(): void {
  for (const ctrl of activeControllers.values()) ctrl.abort();
  activeControllers.clear();
  emit(createInitialState());
}

export async function updateStudentContact(
  studentId: StudentId,
  personalEmail: string,
  phone: string
): Promise<ApiResult<StudentProfileData>> {
  const res = await patchProfileContact(studentId, personalEmail, phone);
  if (res.ok) {
    patchSlice('profile', res.data, { loadedFor: studentId, error: null });
  }
  return res;
}

export async function submitServiceRequest(
  studentId: StudentId,
  serviceType: string,
  semester: string,
  note: string
): Promise<ApiResult<ServiceRequestDto>> {
  const res = await postServiceRequest(studentId, serviceType, semester, note);
  if (res.ok) {
    patchSlice('requests', [res.data, ...(state.requests ?? [])], { loadedFor: studentId, error: null });
  }
  return res;
}

export async function removeServiceRequest(
  studentId: StudentId,
  requestId: number
): Promise<ApiResult<{ requestId: number }>> {
  const res = await deleteServiceRequest(studentId, requestId);
  if (res.ok) {
    patchSlice('requests', (state.requests ?? []).filter(r => r.requestId !== requestId), { loadedFor: studentId });
  }
  return res;
}

function subscribePortal(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePortalSlice<K extends SliceKey>(
  key: K,
  studentId: StudentId
): { data: PortalSlices[K]; loading: boolean; error: string | null } {
  const snap = useSyncExternalStore(subscribePortal, () => state, () => state);
  const sliceMeta = snap.meta[key];
  const stale = sliceMeta.loadedFor !== studentId;

  useEffect(() => {
    void loadSlice(key, studentId);
  }, [key, studentId]);

  return {
    data: stale ? null : snap[key],
    loading: stale || sliceMeta.loading,
    error: stale ? null : sliceMeta.error
  };
}
