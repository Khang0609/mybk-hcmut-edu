import type { DatabaseSync } from 'node:sqlite';
import type { ApiResponse, DkmhMetrics, GroupId, PeriodId, StudentId } from '../shared/types.ts';

const DEFAULT_PERIOD_ID = 791 as PeriodId;

interface GroupRow {
  period_id: number;
  course_id: number;
  registered_count: number;
  max_slots: number;
}

export interface DkmhServiceResult {
  status: number;
  body: ApiResponse<{ nlmhId: GroupId }>;
}

export interface DkmhService {
  trackRequest: () => void;
  getStats: () => DkmhMetrics;
  register: (studentId: StudentId, nlmhId: GroupId, periodId?: PeriodId) => DkmhServiceResult;
}

function safeRollback(db: DatabaseSync): void {
  try {
    db.exec('ROLLBACK');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes('no transaction is active')) {
      throw err;
    }
  }
}

/**
 * Create DKMH domain service owning registration transactions and metrics.
 */
export function createDkmhService(db: DatabaseSync): DkmhService {
  const getGroupStmt = db.prepare(
    'SELECT period_id, course_id, registered_count, max_slots FROM dkmh_groups WHERE group_id = ?'
  );
  const insertRegStmt = db.prepare(
    'INSERT INTO dkmh_registrations (student_id, period_id, course_id, group_id) VALUES (?, ?, ?, ?)'
  );
  const incSeatStmt = db.prepare(
    'UPDATE dkmh_groups SET registered_count = registered_count + 1 WHERE group_id = ? AND registered_count < max_slots'
  );

  const metrics: DkmhMetrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dbErrors: 0 };

  function trackRequest(): void {
    metrics.totalRequests++;
  }

  function getStats(): DkmhMetrics {
    return { ...metrics };
  }

  function register(studentId: StudentId, nlmhId: GroupId, periodId: PeriodId = DEFAULT_PERIOD_ID): DkmhServiceResult {
    const grp = getGroupStmt.get(nlmhId) as GroupRow | undefined;
    if (!grp) {
      return { status: 404, body: { ok: false, code: 'ERROR', msg: 'Group not found', message: 'Group not found' } };
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      insertRegStmt.run(studentId, grp.period_id || periodId, grp.course_id, nlmhId);
      const upd = incSeatStmt.run(nlmhId);
      if (Number(upd.changes) === 0) {
        safeRollback(db);
        metrics.registerFull++;
        return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Class full', message: 'Class full' } };
      }
      db.exec('COMMIT');
      metrics.registerOk++;
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { nlmhId } } };
    } catch (err) {
      safeRollback(db);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('UNIQUE') || msg.includes('PRIMARY KEY')) {
        metrics.registerDup++;
        return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Duplicate course', message: 'Duplicate course' } };
      }
      metrics.dbErrors++;
      return { status: 500, body: { ok: false, code: 'ERROR', msg, message: msg } };
    }
  }

  return { trackRequest, getStats, register };
}
