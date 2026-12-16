import type { DatabaseSync } from 'node:sqlite';
import { matchGroupSchedules } from '../../shared/schedule.ts';
import type { GroupId, KetquaId, PeriodId, ScheduleSlot, StudentId } from '../../shared/types.ts';
import { MAX_CREDITS, prepareDkmhQueryStmts, queryDkmhCatalog, queryStudentDkmhState } from './dkmhQueries.ts';
import type { CatalogSearchParams, DkmhRepository, SeatReservationOutcome } from './dkmhRepository.ts';

type PreparedStmt = ReturnType<DatabaseSync['prepare']>;

interface GroupMetaRow {
  period_id: number;
  course_id: number;
  group_code: string;
  max_slots: number;
  code: string;
  name_vi: string;
  credits: number;
  credits_label: string;
}

interface ExistingRegSchedRow {
  reg_id: number;
  group_id: number;
  group_code: string;
  course_code: string;
}

interface RegDetailRow {
  reg_id: number;
  course_id: number;
  group_id: number;
  group_code: string;
  code: string;
  name_vi: string;
}

interface MutationStmts {
  getGroupMetaStmt: PreparedStmt;
  sumCreditsStmt: PreparedStmt;
  studentRegSchedStmt: PreparedStmt;
  groupSchedStmt: PreparedStmt;
  insertRegStmt: PreparedStmt;
  incSeatStmt: PreparedStmt;
  decSeatStmt: PreparedStmt;
  syncAvailStmt: PreparedStmt;
  unconfirmStmt: PreparedStmt;
  confirmAllStmt: PreparedStmt;
  insertHistStmt: PreparedStmt;
  getRegByIdStmt: PreparedStmt;
  updateRegGroupStmt: PreparedStmt;
  deleteRegStmt: PreparedStmt;
  deleteAllRegStmt: PreparedStmt;
  deleteAllHistStmt: PreparedStmt;
  distinctCoursesStmt: PreparedStmt;
}

function prepareMutationStmts(db: DatabaseSync): MutationStmts {
  return {
    getGroupMetaStmt: db.prepare(
      `SELECT g.period_id, g.course_id, g.group_code, g.max_slots, c.code, c.name_vi, c.credits, c.credits_label
       FROM dkmh_groups g JOIN dkmh_course_catalog c ON c.course_id = g.course_id WHERE g.group_id = ?`
    ),
    sumCreditsStmt: db.prepare(
      `SELECT COALESCE(SUM(c.credits), 0) AS total
       FROM dkmh_registrations r JOIN dkmh_course_catalog c ON c.course_id = r.course_id
       WHERE r.student_id = ? AND r.period_id = ?`
    ),
    studentRegSchedStmt: db.prepare(
      `SELECT r.reg_id, r.group_id, g.group_code, c.code AS course_code
       FROM dkmh_registrations r
       JOIN dkmh_groups g ON g.group_id = r.group_id
       JOIN dkmh_course_catalog c ON c.course_id = r.course_id
       WHERE r.student_id = ? AND r.period_id = ?`
    ),
    groupSchedStmt: db.prepare('SELECT day_of_week, day_label, periods_mask, weeks_mask, room, campus, bt_tn FROM dkmh_schedules WHERE group_id = ?'),
    insertRegStmt: db.prepare('INSERT INTO dkmh_registrations (student_id, period_id, course_id, group_id) VALUES (?, ?, ?, ?)'),
    incSeatStmt: db.prepare('UPDATE dkmh_groups SET registered_count = registered_count + 1 WHERE group_id = ? AND registered_count < max_slots'),
    decSeatStmt: db.prepare('UPDATE dkmh_groups SET registered_count = MAX(0, registered_count - 1) WHERE group_id = ?'),
    syncAvailStmt: db.prepare(
      `UPDATE dkmh_course_catalog SET available_groups = (
         SELECT COUNT(*) FROM dkmh_groups WHERE course_id = dkmh_course_catalog.course_id AND period_id = dkmh_course_catalog.period_id AND registered_count < max_slots
       ) WHERE course_id = ? AND period_id = ?`
    ),
    unconfirmStmt: db.prepare('UPDATE dkmh_registrations SET confirmed = 0 WHERE student_id = ? AND period_id = ?'),
    confirmAllStmt: db.prepare('UPDATE dkmh_registrations SET confirmed = 1 WHERE student_id = ? AND period_id = ?'),
    insertHistStmt: db.prepare('INSERT INTO dkmh_history (student_id, period_id, created_at, action, course_code, course_name, group_code, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    getRegByIdStmt: db.prepare(
      `SELECT r.reg_id, r.course_id, r.group_id, g.group_code, c.code, c.name_vi
       FROM dkmh_registrations r JOIN dkmh_groups g ON g.group_id = r.group_id JOIN dkmh_course_catalog c ON c.course_id = r.course_id
       WHERE r.reg_id = ? AND r.student_id = ? AND r.period_id = ?`
    ),
    updateRegGroupStmt: db.prepare('UPDATE dkmh_registrations SET group_id = ?, confirmed = 0 WHERE reg_id = ? AND student_id = ?'),
    deleteRegStmt: db.prepare('DELETE FROM dkmh_registrations WHERE reg_id = ? AND student_id = ? AND period_id = ?'),
    deleteAllRegStmt: db.prepare('DELETE FROM dkmh_registrations WHERE student_id = ? AND period_id = ?'),
    deleteAllHistStmt: db.prepare('DELETE FROM dkmh_history WHERE student_id = ? AND period_id = ?'),
    distinctCoursesStmt: db.prepare('SELECT DISTINCT course_id FROM dkmh_registrations WHERE student_id = ? AND period_id = ?')
  };
}

function safeRollback(db: DatabaseSync): void {
  try {
    db.exec('ROLLBACK');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes('no transaction is active')) throw err;
  }
}

function loadGroupSchedules(stmt: PreparedStmt, groupId: number): ScheduleSlot[] {
  const rows = stmt.all(groupId) as Array<{
    day_of_week: number | null; day_label: string | null; periods_mask: string | null;
    weeks_mask: string | null; room: string | null; campus: string | null; bt_tn: string | null;
  }>;
  return rows.map(r => ({
    thu: r.day_label ?? (r.day_of_week ? `Thứ ${r.day_of_week}` : ''),
    tiet: r.periods_mask ?? '',
    phong: r.room ?? '',
    cs: r.campus ?? '',
    btTn: r.bt_tn ?? '',
    tuanHoc: r.weeks_mask ?? ''
  }));
}

function findConflictInDb(stmts: MutationStmts, studentId: StudentId, periodId: PeriodId, candidateGroupId: GroupId, ignoreRegId: number | null) {
  const candidateScheds = loadGroupSchedules(stmts.groupSchedStmt, candidateGroupId);
  if (candidateScheds.length === 0) return null;
  const regs = stmts.studentRegSchedStmt.all(studentId, periodId) as unknown as ExistingRegSchedRow[];
  for (const r of regs) {
    if (ignoreRegId !== null && r.reg_id === ignoreRegId) continue;
    const hit = matchGroupSchedules(candidateScheds, loadGroupSchedules(stmts.groupSchedStmt, r.group_id));
    if (hit) return { conflictMaMH: r.course_code, conflictNhomLop: r.group_code, slotThu: hit.thu };
  }
  return null;
}

function reserveSeat(db: DatabaseSync, stmts: MutationStmts, studentId: StudentId, nlmhId: GroupId, periodId: PeriodId, checkConflict: boolean): SeatReservationOutcome {
  const grp = stmts.getGroupMetaStmt.get(nlmhId) as GroupMetaRow | undefined;
  if (!grp) return { kind: 'NOT_FOUND' };
  const effectivePeriod = (grp.period_id || periodId) as PeriodId;

  db.exec('BEGIN IMMEDIATE');
  try {
    const currentCredits = Number((stmts.sumCreditsStmt.get(studentId, effectivePeriod) as { total: number }).total ?? 0);
    if (currentCredits + grp.credits > MAX_CREDITS) {
      safeRollback(db);
      return { kind: 'MAX_CREDITS', currentCredits, maxCredits: MAX_CREDITS };
    }
    const conflict = checkConflict ? findConflictInDb(stmts, studentId, effectivePeriod, nlmhId, null) : null;
    if (conflict) {
      safeRollback(db);
      return { kind: 'CONFLICT', ...conflict };
    }
    stmts.insertRegStmt.run(studentId, effectivePeriod, grp.course_id, nlmhId);
    if (Number(stmts.incSeatStmt.run(nlmhId).changes) === 0) {
      safeRollback(db);
      return { kind: 'FULL', nhomLop: grp.group_code, maxSlots: grp.max_slots };
    }
    stmts.syncAvailStmt.run(grp.course_id, effectivePeriod);
    stmts.unconfirmStmt.run(studentId, effectivePeriod);
    stmts.insertHistStmt.run(studentId, effectivePeriod, new Date().toLocaleString('vi-VN'), 'Đăng ký', grp.code, grp.name_vi, grp.group_code, `Đăng ký nhóm ${grp.group_code} (${grp.credits_label} TC)`);
    db.exec('COMMIT');
    return { kind: 'OK', nlmhId, maMH: grp.code, tenMH: grp.name_vi, nhomLop: grp.group_code };
  } catch (err) {
    safeRollback(db);
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE') || msg.includes('PRIMARY KEY')) return { kind: 'DUPLICATE', maMH: grp.code };
    return { kind: 'DB_ERROR', message: msg };
  }
}

function switchGroup(db: DatabaseSync, stmts: MutationStmts, studentId: StudentId, ketquaId: KetquaId, newNlmhId: GroupId, periodId: PeriodId, checkConflict: boolean): SeatReservationOutcome {
  const newGrp = stmts.getGroupMetaStmt.get(newNlmhId) as GroupMetaRow | undefined;
  if (!newGrp) return { kind: 'NOT_FOUND' };
  const effectivePeriod = (newGrp.period_id || periodId) as PeriodId;

  db.exec('BEGIN IMMEDIATE');
  try {
    const reg = stmts.getRegByIdStmt.get(ketquaId, studentId, effectivePeriod) as RegDetailRow | undefined;
    if (!reg || reg.course_id !== newGrp.course_id) {
      safeRollback(db);
      return { kind: 'NOT_FOUND' };
    }
    if (reg.group_id === newNlmhId) {
      db.exec('COMMIT');
      return { kind: 'OK', nlmhId: newNlmhId, maMH: newGrp.code, tenMH: newGrp.name_vi, nhomLop: newGrp.group_code };
    }
    const conflict = checkConflict ? findConflictInDb(stmts, studentId, effectivePeriod, newNlmhId, ketquaId) : null;
    if (conflict) {
      safeRollback(db);
      return { kind: 'CONFLICT', ...conflict };
    }
    if (Number(stmts.incSeatStmt.run(newNlmhId).changes) === 0) {
      safeRollback(db);
      return { kind: 'FULL', nhomLop: newGrp.group_code, maxSlots: newGrp.max_slots };
    }
    stmts.decSeatStmt.run(reg.group_id);
    stmts.updateRegGroupStmt.run(newNlmhId, ketquaId, studentId);
    stmts.unconfirmStmt.run(studentId, effectivePeriod);
    stmts.syncAvailStmt.run(newGrp.course_id, effectivePeriod);
    stmts.insertHistStmt.run(studentId, effectivePeriod, new Date().toLocaleString('vi-VN'), 'Đổi nhóm', newGrp.code, newGrp.name_vi, newGrp.group_code, `Đổi từ ${reg.group_code} sang ${newGrp.group_code}`);
    db.exec('COMMIT');
    return { kind: 'OK', nlmhId: newNlmhId, maMH: newGrp.code, tenMH: newGrp.name_vi, nhomLop: newGrp.group_code };
  } catch (err) {
    safeRollback(db);
    return { kind: 'DB_ERROR', message: err instanceof Error ? err.message : String(err) };
  }
}

function cancelRegistration(db: DatabaseSync, stmts: MutationStmts, studentId: StudentId, ketquaId: KetquaId, periodId: PeriodId): { ok: boolean; maMH?: string } {
  db.exec('BEGIN IMMEDIATE');
  try {
    const reg = stmts.getRegByIdStmt.get(ketquaId, studentId, periodId) as RegDetailRow | undefined;
    if (!reg) {
      safeRollback(db);
      return { ok: false };
    }
    stmts.deleteRegStmt.run(ketquaId, studentId, periodId);
    stmts.decSeatStmt.run(reg.group_id);
    stmts.syncAvailStmt.run(reg.course_id, periodId);
    stmts.unconfirmStmt.run(studentId, periodId);
    stmts.insertHistStmt.run(studentId, periodId, new Date().toLocaleString('vi-VN'), 'Hủy ĐK', reg.code, reg.name_vi, reg.group_code, `Hủy đăng ký nhóm ${reg.group_code}`);
    db.exec('COMMIT');
    return { ok: true, maMH: reg.code };
  } catch {
    safeRollback(db);
    return { ok: false };
  }
}

function confirmAll(db: DatabaseSync, stmts: MutationStmts, studentId: StudentId, periodId: PeriodId): { ok: boolean; count: number; totalCredits: number } {
  const regs = stmts.studentRegSchedStmt.all(studentId, periodId) as unknown as ExistingRegSchedRow[];
  if (regs.length === 0) return { ok: false, count: 0, totalCredits: 0 };
  const totalCredits = Number((stmts.sumCreditsStmt.get(studentId, periodId) as { total: number }).total ?? 0);
  db.exec('BEGIN IMMEDIATE');
  try {
    stmts.confirmAllStmt.run(studentId, periodId);
    stmts.insertHistStmt.run(studentId, periodId, new Date().toLocaleString('vi-VN'), 'Xác nhận', '', '', '', `Xác nhận ${regs.length} môn (${totalCredits} TC)`);
    db.exec('COMMIT');
    return { ok: true, count: regs.length, totalCredits };
  } catch {
    safeRollback(db);
    return { ok: false, count: 0, totalCredits: 0 };
  }
}

function resetStudent(db: DatabaseSync, stmts: MutationStmts, studentId: StudentId, periodId: PeriodId): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    const regs = stmts.studentRegSchedStmt.all(studentId, periodId) as Array<{ group_id: number }>;
    const courseIds = stmts.distinctCoursesStmt.all(studentId, periodId) as Array<{ course_id: number }>;
    for (const r of regs) stmts.decSeatStmt.run(r.group_id);
    stmts.deleteAllRegStmt.run(studentId, periodId);
    stmts.deleteAllHistStmt.run(studentId, periodId);
    for (const c of courseIds) stmts.syncAvailStmt.run(c.course_id, periodId);
    db.exec('COMMIT');
  } catch (err) {
    safeRollback(db);
    throw err;
  }
}

export function createSqliteDkmhRepository(db: DatabaseSync): DkmhRepository {
  const queryStmts = prepareDkmhQueryStmts(db);
  const mutStmts = prepareMutationStmts(db);

  return {
    searchCatalog: (params: CatalogSearchParams) => queryDkmhCatalog(queryStmts, params.query, params.availOnly, params.page, params.pageSize, params.periodId),
    getStudentState: (studentId, periodId) => queryStudentDkmhState(queryStmts, studentId, periodId),
    reserveSeatAtomic: (studentId, nlmhId, periodId, checkConflict = true) => reserveSeat(db, mutStmts, studentId, nlmhId, periodId, checkConflict),
    switchGroupAtomic: (studentId, ketquaId, newNlmhId, periodId, checkConflict = true) => switchGroup(db, mutStmts, studentId, ketquaId, newNlmhId, periodId, checkConflict),
    cancelRegistrationAtomic: (studentId, ketquaId, periodId) => cancelRegistration(db, mutStmts, studentId, ketquaId, periodId),
    confirmRegistrations: (studentId, periodId) => confirmAll(db, mutStmts, studentId, periodId),
    resetStudentDkmh: (studentId, periodId) => resetStudent(db, mutStmts, studentId, periodId)
  };
}
