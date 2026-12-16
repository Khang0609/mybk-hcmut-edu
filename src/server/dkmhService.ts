import type {
  ApiResponse,
  DkmhCatalogPage,
  DkmhMetrics,
  DkmhStateDto,
  GroupId,
  KetquaId,
  PeriodId,
  StudentId
} from '../shared/types.ts';
import type { DkmhRepository, SeatReservationOutcome } from './repositories/dkmhRepository.ts';

const DEFAULT_PERIOD_ID = 791 as PeriodId;

export interface DkmhServiceResult<T = { nlmhId: GroupId }> {
  status: 200 | 404 | 409 | 500;
  body: ApiResponse<T>;
}

export interface DkmhService {
  trackRequest: () => void;
  getStats: () => DkmhMetrics;
  searchCatalog: (query: string, availOnly: boolean, page: number, pageSize: number, periodId?: PeriodId) => DkmhCatalogPage;
  getStudentState: (studentId: StudentId, periodId?: PeriodId) => DkmhStateDto;
  register: (studentId: StudentId, nlmhId: GroupId, checkConflict?: boolean, periodId?: PeriodId) => DkmhServiceResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>;
  switchGroup: (studentId: StudentId, ketquaId: KetquaId, nlmhId: GroupId, checkConflict?: boolean, periodId?: PeriodId) => DkmhServiceResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }>;
  cancel: (studentId: StudentId, ketquaId: KetquaId, periodId?: PeriodId) => DkmhServiceResult<{ ketquaId: KetquaId; maMH: string }>;
  confirm: (studentId: StudentId, periodId?: PeriodId) => DkmhServiceResult<{ count: number; totalCredits: number }>;
  reset: (studentId: StudentId, periodId?: PeriodId) => DkmhServiceResult<{ reset: true }>;
}

function mapReservationOutcome(
  outcome: SeatReservationOutcome,
  metrics: DkmhMetrics
): DkmhServiceResult<{ nlmhId: GroupId; maMH: string; nhomLop: string }> {
  if (outcome.kind === 'OK') {
    metrics.registerOk++;
    return { status: 200, body: { ok: true, code: 'SUCCESS', data: { nlmhId: outcome.nlmhId, maMH: outcome.maMH, nhomLop: outcome.nhomLop } } };
  }
  if (outcome.kind === 'NOT_FOUND') {
    return { status: 404, body: { ok: false, code: 'ERROR', message: 'Không tìm thấy nhóm lớp học phần.' } };
  }
  if (outcome.kind === 'FULL') {
    metrics.registerFull++;
    return { status: 409, body: { ok: false, code: 'ERROR', message: `Nhóm lớp ${outcome.nhomLop} đã đủ sĩ số (${outcome.maxSlots}/${outcome.maxSlots}).` } };
  }
  if (outcome.kind === 'DUPLICATE') {
    metrics.registerDup++;
    return { status: 409, body: { ok: false, code: 'ERROR', message: `Môn ${outcome.maMH} đã được đăng ký. Hãy dùng chức năng "Đổi nhóm".` } };
  }
  if (outcome.kind === 'MAX_CREDITS') {
    return { status: 409, body: { ok: false, code: 'ERROR', message: `Không thể đăng ký: vượt quá giới hạn ${outcome.maxCredits} tín chỉ (hiện có ${outcome.currentCredits} TC).` } };
  }
  if (outcome.kind === 'CONFLICT') {
    return { status: 409, body: { ok: false, code: 'ERROR', message: `Trùng lịch học với môn ${outcome.conflictMaMH} (${outcome.conflictNhomLop}) vào ${outcome.slotThu}.` } };
  }
  metrics.dbErrors++;
  return { status: 500, body: { ok: false, code: 'ERROR', message: outcome.message } };
}

/**
 * Create DKMH domain service owning registration metrics and outcome mapping.
 */
export function createDkmhService(repo: DkmhRepository): DkmhService {
  const metrics: DkmhMetrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dbErrors: 0 };

  return {
    trackRequest: () => { metrics.totalRequests++; },
    getStats: () => ({ ...metrics }),
    searchCatalog: (query, availOnly, page, pageSize, periodId = DEFAULT_PERIOD_ID) =>
      repo.searchCatalog({ query, availOnly, page, pageSize, periodId }),
    getStudentState: (studentId, periodId = DEFAULT_PERIOD_ID) =>
      repo.getStudentState(studentId, periodId),
    register: (studentId, nlmhId, checkConflict = true, periodId = DEFAULT_PERIOD_ID) =>
      mapReservationOutcome(repo.reserveSeatAtomic(studentId, nlmhId, periodId, checkConflict), metrics),
    switchGroup: (studentId, ketquaId, nlmhId, checkConflict = true, periodId = DEFAULT_PERIOD_ID) =>
      mapReservationOutcome(repo.switchGroupAtomic(studentId, ketquaId, nlmhId, periodId, checkConflict), metrics),
    cancel: (studentId, ketquaId, periodId = DEFAULT_PERIOD_ID) => {
      const res = repo.cancelRegistrationAtomic(studentId, ketquaId, periodId);
      if (!res.ok) return { status: 404, body: { ok: false, code: 'ERROR', message: 'Không tìm thấy kết quả đăng ký cần hủy.' } };
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { ketquaId, maMH: res.maMH ?? '' } } };
    },
    confirm: (studentId, periodId = DEFAULT_PERIOD_ID) => {
      const res = repo.confirmRegistrations(studentId, periodId);
      if (!res.ok) return { status: 409, body: { ok: false, code: 'ERROR', message: 'Bạn chưa đăng ký môn học nào để xác nhận.' } };
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { count: res.count, totalCredits: res.totalCredits } } };
    },
    reset: (studentId, periodId = DEFAULT_PERIOD_ID) => {
      repo.resetStudentDkmh(studentId, periodId);
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { reset: true } } };
    }
  };
}
