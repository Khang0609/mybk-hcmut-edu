import type { ApiResponse, DkmhMetrics, GroupId, PeriodId, StudentId } from '../shared/types.ts';
import type { DkmhRepository } from './repositories/dkmhRepository.ts';

const DEFAULT_PERIOD_ID = 791 as PeriodId;

export interface DkmhServiceResult {
  status: 200 | 404 | 409 | 500;
  body: ApiResponse<{ nlmhId: GroupId }>;
}

export interface DkmhService {
  trackRequest: () => void;
  getStats: () => DkmhMetrics;
  register: (studentId: StudentId, nlmhId: GroupId, periodId?: PeriodId) => DkmhServiceResult;
}

/**
 * Create DKMH domain service owning registration metrics and outcome mapping.
 */
export function createDkmhService(repo: DkmhRepository): DkmhService {
  const metrics: DkmhMetrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dbErrors: 0 };

  function trackRequest(): void {
    metrics.totalRequests++;
  }

  function getStats(): DkmhMetrics {
    return { ...metrics };
  }

  function register(studentId: StudentId, nlmhId: GroupId, periodId: PeriodId = DEFAULT_PERIOD_ID): DkmhServiceResult {
    const outcome = repo.reserveSeatAtomic(studentId, nlmhId, periodId);
    if (outcome.kind === 'OK') {
      metrics.registerOk++;
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { nlmhId: outcome.nlmhId } } };
    }
    if (outcome.kind === 'NOT_FOUND') {
      return { status: 404, body: { ok: false, code: 'ERROR', msg: 'Group not found', message: 'Group not found' } };
    }
    if (outcome.kind === 'FULL') {
      metrics.registerFull++;
      return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Class full', message: 'Class full' } };
    }
    if (outcome.kind === 'DUPLICATE') {
      metrics.registerDup++;
      return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Duplicate course', message: 'Duplicate course' } };
    }
    metrics.dbErrors++;
    return { status: 500, body: { ok: false, code: 'ERROR', msg: outcome.message, message: outcome.message } };
  }

  return { trackRequest, getStats, register };
}
