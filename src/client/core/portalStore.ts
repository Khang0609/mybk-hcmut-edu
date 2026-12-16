import { useSyncExternalStore } from 'react';
import type {
  ApiResponse,
  ExamScheduleDto,
  GradesOverviewDto,
  ServiceRequestDto,
  StudentId,
  StudentProfileData,
  TuitionRecordDto
} from '../../shared/types.ts';

export interface PortalDataState {
  profile: StudentProfileData | null;
  exams: ExamScheduleDto[] | null;
  grades: GradesOverviewDto | null;
  invoices: TuitionRecordDto[] | null;
  requests: ServiceRequestDto[] | null;
  loadedFor: StudentId | null;
  loading: boolean;
}

let state: PortalDataState = {
  profile: null,
  exams: null,
  grades: null,
  invoices: null,
  requests: null,
  loadedFor: null,
  loading: false
};

const listeners = new Set<() => void>();

function emit(patch: Partial<PortalDataState>): void {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !body.ok) {
    throw new Error(body.ok ? `HTTP ${res.status}` : body.message);
  }
  return body.data;
}

let inFlightFor: StudentId | null = null;

export function ensurePortalDataLoaded(studentId: StudentId): void {
  if (state.loadedFor === studentId || inFlightFor === studentId) return;
  inFlightFor = studentId;
  emit({ loading: true });
  Promise.all([
    fetchJson<StudentProfileData>(`/api/profile/${studentId}`),
    fetchJson<{ exams: ExamScheduleDto[] }>(`/api/schedule/${studentId}`),
    fetchJson<GradesOverviewDto>(`/api/grades/${studentId}`),
    fetchJson<{ invoices: TuitionRecordDto[] }>(`/api/tuition/${studentId}`),
    fetchJson<{ requests: ServiceRequestDto[] }>(`/api/services/${studentId}`)
  ])
    .then(([profile, sched, grades, tuition, svc]) => {
      emit({
        profile,
        exams: sched.exams,
        grades,
        invoices: tuition.invoices,
        requests: svc.requests,
        loadedFor: studentId,
        loading: false
      });
    })
    .catch(() => {
      emit({ loading: false });
    })
    .finally(() => {
      inFlightFor = null;
    });
}

export async function updateStudentContact(studentId: StudentId, personalEmail: string, phone: string): Promise<void> {
  const updated = await fetchJson<StudentProfileData>(`/api/profile/${studentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personalEmail, phone })
  });
  emit({ profile: updated });
}

export async function submitServiceRequest(
  studentId: StudentId,
  serviceType: string,
  semester: string,
  note: string
): Promise<void> {
  const created = await fetchJson<ServiceRequestDto>(`/api/services/${studentId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serviceType, semester, note })
  });
  emit({ requests: [created, ...(state.requests ?? [])] });
}

export async function removeServiceRequest(studentId: StudentId, requestId: number): Promise<void> {
  await fetchJson<{ requestId: number }>(`/api/services/${studentId}/${requestId}`, { method: 'DELETE' });
  emit({ requests: (state.requests ?? []).filter(r => r.requestId !== requestId) });
}

export function usePortalData(studentId: StudentId): PortalDataState {
  ensurePortalDataLoaded(studentId);
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state
  );
}
