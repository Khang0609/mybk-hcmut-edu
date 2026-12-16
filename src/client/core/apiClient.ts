import type {
  ApiResponse,
  DkmhCatalogPage,
  DkmhStateDto,
  ExamScheduleDto,
  GradesOverviewDto,
  GroupId,
  KetquaId,
  ServiceRequestDto,
  StudentId,
  StudentProfileData,
  TuitionRecordDto
} from '../../shared/types.ts';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, init);
    const body = (await res.json()) as ApiResponse<T>;
    if (!res.ok || !body.ok) {
      return { ok: false, message: body.ok ? `HTTP ${res.status}` : body.message };
    }
    return { ok: true, data: body.data };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, message: 'ABORTED' };
    }
    return { ok: false, message: 'Không thể kết nối máy chủ.' };
  }
}

function jsonPostInit(payload: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
}

export function fetchDkmhCatalog(
  params: { q: string; availOnly: boolean; page: number; pageSize: number },
  signal?: AbortSignal
): Promise<ApiResult<DkmhCatalogPage>> {
  const qs = new URLSearchParams({
    q: params.q,
    availOnly: params.availOnly ? '1' : '0',
    page: String(params.page),
    pageSize: String(params.pageSize)
  });
  return requestJson<DkmhCatalogPage>(`/api/dkmh/courses?${qs.toString()}`, { signal });
}

export function fetchDkmhState(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<DkmhStateDto>> {
  return requestJson<DkmhStateDto>(`/api/dkmh/registrations/${studentId}`, { signal });
}

export function postDkmhRegister(
  studentId: StudentId,
  nlmhId: GroupId,
  checkConflict: boolean
): Promise<ApiResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>> {
  return requestJson('/api/register', jsonPostInit({ studentId, nlmhId, checkConflict }));
}

export function postDkmhSwitch(
  studentId: StudentId,
  ketquaId: KetquaId,
  nlmhId: GroupId,
  checkConflict: boolean
): Promise<ApiResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>> {
  return requestJson('/api/dkmh/switch', jsonPostInit({ studentId, ketquaId, nlmhId, checkConflict }));
}

export function deleteDkmhRegistration(
  studentId: StudentId,
  ketquaId: KetquaId
): Promise<ApiResult<{ ketquaId: KetquaId; maMH: string }>> {
  return requestJson(`/api/dkmh/registrations/${studentId}/${ketquaId}`, { method: 'DELETE' });
}

export function postDkmhConfirm(studentId: StudentId): Promise<ApiResult<{ count: number; totalCredits: number }>> {
  return requestJson('/api/dkmh/confirm', jsonPostInit({ studentId }));
}

export function postDkmhReset(studentId: StudentId): Promise<ApiResult<{ reset: true }>> {
  return requestJson('/api/dkmh/reset', jsonPostInit({ studentId }));
}

export function fetchProfile(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<StudentProfileData>> {
  return requestJson<StudentProfileData>(`/api/profile/${studentId}`, { signal });
}

export function patchProfileContact(
  studentId: StudentId,
  personalEmail: string,
  phone: string
): Promise<ApiResult<StudentProfileData>> {
  return requestJson<StudentProfileData>(`/api/profile/${studentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personalEmail, phone })
  });
}

export function fetchExamSchedule(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<{ exams: ExamScheduleDto[] }>> {
  return requestJson<{ exams: ExamScheduleDto[] }>(`/api/schedule/${studentId}`, { signal });
}

export function fetchGradesOverview(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<GradesOverviewDto>> {
  return requestJson<GradesOverviewDto>(`/api/grades/${studentId}`, { signal });
}

export function fetchTuitionInvoices(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<{ invoices: TuitionRecordDto[] }>> {
  return requestJson<{ invoices: TuitionRecordDto[] }>(`/api/tuition/${studentId}`, { signal });
}

export function fetchServiceRequests(studentId: StudentId, signal?: AbortSignal): Promise<ApiResult<{ requests: ServiceRequestDto[] }>> {
  return requestJson<{ requests: ServiceRequestDto[] }>(`/api/services/${studentId}`, { signal });
}

export function postServiceRequest(
  studentId: StudentId,
  serviceType: string,
  semester: string,
  note: string
): Promise<ApiResult<ServiceRequestDto>> {
  return requestJson<ServiceRequestDto>(`/api/services/${studentId}`, jsonPostInit({ serviceType, semester, note }));
}

export function deleteServiceRequest(
  studentId: StudentId,
  requestId: number
): Promise<ApiResult<{ requestId: number }>> {
  return requestJson<{ requestId: number }>(`/api/services/${studentId}/${requestId}`, { method: 'DELETE' });
}
