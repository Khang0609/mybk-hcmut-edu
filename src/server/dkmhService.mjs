const DEFAULT_PERIOD_ID = 791;

function safeRollback(db) {
  try {
    db.exec('ROLLBACK');
  } catch (err) {
    if (!String(err.message).includes('no transaction is active')) {
      throw err;
    }
  }
}

/**
 * Create DKMH domain service owning registration transactions and metrics.
 */
export function createDkmhService(db) {
  const getGroupStmt = db.prepare(
    'SELECT period_id, course_id, registered_count, max_slots FROM dkmh_groups WHERE group_id = ?'
  );
  const insertRegStmt = db.prepare(
    'INSERT INTO dkmh_registrations (student_id, period_id, course_id, group_id) VALUES (?, ?, ?, ?)'
  );
  const incSeatStmt = db.prepare(
    'UPDATE dkmh_groups SET registered_count = registered_count + 1 WHERE group_id = ? AND registered_count < max_slots'
  );

  const metrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dbErrors: 0 };

  function trackRequest() {
    metrics.totalRequests++;
  }

  function getStats() {
    return { ...metrics };
  }

  function register(studentId, nlmhId, periodId = DEFAULT_PERIOD_ID) {
    const id = Number(nlmhId);
    const grp = getGroupStmt.get(id);
    if (!grp) {
      return { status: 404, body: { ok: false, code: 'ERROR', msg: 'Group not found', message: 'Group not found' } };
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      insertRegStmt.run(studentId, grp.period_id || periodId, grp.course_id, id);
      const upd = incSeatStmt.run(id);
      if (upd.changes === 0) {
        safeRollback(db);
        metrics.registerFull++;
        return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Class full', message: 'Class full' } };
      }
      db.exec('COMMIT');
      metrics.registerOk++;
      return { status: 200, body: { ok: true, code: 'SUCCESS', data: { nlmhId: id } } };
    } catch (err) {
      safeRollback(db);
      if (String(err.message).includes('UNIQUE') || String(err.message).includes('PRIMARY KEY')) {
        metrics.registerDup++;
        return { status: 409, body: { ok: false, code: 'ERROR', msg: 'Duplicate course', message: 'Duplicate course' } };
      }
      metrics.dbErrors++;
      return { status: 500, body: { ok: false, code: 'ERROR', msg: err.message, message: err.message } };
    }
  }

  return { trackRequest, getStats, register };
}
