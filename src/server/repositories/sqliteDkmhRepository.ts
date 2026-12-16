import type { DatabaseSync } from 'node:sqlite';
import type { GroupId, PeriodId, StudentId } from '../../shared/types.ts';
import type { DkmhRepository, SeatReservationOutcome } from './dkmhRepository.ts';

interface GroupRow {
  period_id: number;
  course_id: number;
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

export function createSqliteDkmhRepository(db: DatabaseSync): DkmhRepository {
  const getGroupStmt = db.prepare(
    'SELECT period_id, course_id FROM dkmh_groups WHERE group_id = ?'
  );
  const insertRegStmt = db.prepare(
    'INSERT INTO dkmh_registrations (student_id, period_id, course_id, group_id) VALUES (?, ?, ?, ?)'
  );
  const incSeatStmt = db.prepare(
    'UPDATE dkmh_groups SET registered_count = registered_count + 1 WHERE group_id = ? AND registered_count < max_slots'
  );

  function reserveSeatAtomic(studentId: StudentId, nlmhId: GroupId, periodId: PeriodId): SeatReservationOutcome {
    const grp = getGroupStmt.get(nlmhId) as GroupRow | undefined;
    if (!grp) return { kind: 'NOT_FOUND' };

    db.exec('BEGIN IMMEDIATE');
    try {
      insertRegStmt.run(studentId, grp.period_id || periodId, grp.course_id, nlmhId);
      const upd = incSeatStmt.run(nlmhId);
      if (Number(upd.changes) === 0) {
        safeRollback(db);
        return { kind: 'FULL' };
      }
      db.exec('COMMIT');
      return { kind: 'OK', nlmhId };
    } catch (err) {
      safeRollback(db);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('UNIQUE') || msg.includes('PRIMARY KEY')) {
        return { kind: 'DUPLICATE' };
      }
      return { kind: 'DB_ERROR', message: msg };
    }
  }

  return { reserveSeatAtomic };
}
