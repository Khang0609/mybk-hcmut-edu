import type { DatabaseSync } from 'node:sqlite';
import { normalizeSearchText } from '../../shared/parsers.ts';
import type {
  ClassGroup,
  Course,
  CourseId,
  DkmhCatalogPage,
  DkmhStateDto,
  GroupId,
  HistoryEntry,
  KetquaId,
  PeriodId,
  RegistrationRecord,
  ScheduleSlot,
  StudentId
} from '../../shared/types.ts';

export const MAX_CREDITS = 24;

type PreparedStmt = ReturnType<DatabaseSync['prepare']>;

export interface CatalogRow {
  course_id: number;
  code: string;
  name_vi: string;
  credits_label: string;
  course_type: string;
}

interface GroupRow {
  group_id: number;
  course_id: number;
  group_code: string;
  lecturer: string | null;
  language: string | null;
  nhom_lt: string | null;
  nhom_bt: string | null;
  gv_bttn: string | null;
  si_so_lt: string | null;
  registered_count: number;
  max_slots: number;
}

interface SchedRow {
  group_id: number;
  day_of_week: number | null;
  day_label: string | null;
  periods_mask: string | null;
  weeks_mask: string | null;
  room: string | null;
  campus: string | null;
  bt_tn: string | null;
}

export interface DkmhQueryStmts {
  metaStmt: PreparedStmt;
  countAllStmt: PreparedStmt;
  countAvailStmt: PreparedStmt;
  countSearchStmt: PreparedStmt;
  countSearchAvailStmt: PreparedStmt;
  pageAllStmt: PreparedStmt;
  pageAvailStmt: PreparedStmt;
  pageSearchStmt: PreparedStmt;
  pageSearchAvailStmt: PreparedStmt;
  groupsByCourseStmt: PreparedStmt;
  schedsByGroupStmt: PreparedStmt;
  regsStmt: PreparedStmt;
  catalogByCourseStmt: PreparedStmt;
  historyStmt: PreparedStmt;
}

export function prepareDkmhQueryStmts(db: DatabaseSync): DkmhQueryStmts {
  return {
    metaStmt: db.prepare('SELECT (SELECT COUNT(*) FROM dkmh_course_catalog WHERE period_id = ?) AS totalCourses, (SELECT COUNT(*) FROM dkmh_groups WHERE period_id = ?) AS totalGroups'),
    countAllStmt: db.prepare('SELECT COUNT(*) AS c FROM dkmh_course_catalog WHERE period_id = ?'),
    countAvailStmt: db.prepare('SELECT COUNT(*) AS c FROM dkmh_course_catalog WHERE period_id = ? AND available_groups > 0'),
    countSearchStmt: db.prepare('SELECT COUNT(*) AS c FROM dkmh_course_catalog WHERE period_id = ? AND search_text LIKE ?'),
    countSearchAvailStmt: db.prepare('SELECT COUNT(*) AS c FROM dkmh_course_catalog WHERE period_id = ? AND available_groups > 0 AND search_text LIKE ?'),
    pageAllStmt: db.prepare('SELECT course_id, code, name_vi, credits_label, course_type FROM dkmh_course_catalog WHERE period_id = ? ORDER BY code ASC LIMIT ? OFFSET ?'),
    pageAvailStmt: db.prepare('SELECT course_id, code, name_vi, credits_label, course_type FROM dkmh_course_catalog WHERE period_id = ? AND available_groups > 0 ORDER BY code ASC LIMIT ? OFFSET ?'),
    pageSearchStmt: db.prepare('SELECT course_id, code, name_vi, credits_label, course_type FROM dkmh_course_catalog WHERE period_id = ? AND search_text LIKE ? ORDER BY code ASC LIMIT ? OFFSET ?'),
    pageSearchAvailStmt: db.prepare('SELECT course_id, code, name_vi, credits_label, course_type FROM dkmh_course_catalog WHERE period_id = ? AND available_groups > 0 AND search_text LIKE ? ORDER BY code ASC LIMIT ? OFFSET ?'),
    groupsByCourseStmt: db.prepare('SELECT * FROM dkmh_groups WHERE period_id = ? AND course_id = ? ORDER BY group_id ASC'),
    schedsByGroupStmt: db.prepare('SELECT * FROM dkmh_schedules WHERE group_id = ? ORDER BY schedule_id ASC'),
    regsStmt: db.prepare('SELECT reg_id, course_id, group_id, confirmed, created_at FROM dkmh_registrations WHERE student_id = ? AND period_id = ? ORDER BY reg_id ASC'),
    catalogByCourseStmt: db.prepare('SELECT course_id, code, name_vi, credits_label, course_type FROM dkmh_course_catalog WHERE course_id = ?'),
    historyStmt: db.prepare('SELECT created_at, action, course_code, course_name, group_code, detail FROM dkmh_history WHERE student_id = ? AND period_id = ? ORDER BY history_id DESC LIMIT 100')
  };
}

function toScheduleSlot(r: SchedRow): ScheduleSlot {
  return {
    thu: r.day_label ?? (r.day_of_week ? `Thứ ${r.day_of_week}` : ''),
    tiet: r.periods_mask ?? '',
    phong: r.room ?? '',
    cs: r.campus ?? '',
    btTn: r.bt_tn ?? '',
    tuanHoc: r.weeks_mask ?? ''
  };
}

function toClassGroup(g: GroupRow, schedulesByGroup: Map<number, ScheduleSlot[]>): ClassGroup {
  return {
    nlmhId: g.group_id as GroupId,
    nhomLop: g.group_code,
    siSoToiDa: g.max_slots,
    daDangKy: g.registered_count,
    ngonNgu: g.language ?? '',
    nhomLT: g.nhom_lt ?? '',
    giangVien: g.lecturer ?? '',
    nhomBT: g.nhom_bt ?? '',
    giangVienBTTN: g.gv_bttn ?? '',
    siSoLT: g.si_so_lt ?? '',
    schedules: schedulesByGroup.get(g.group_id) ?? []
  };
}

function hydrateCourses(stmts: DkmhQueryStmts, rows: CatalogRow[], periodId: PeriodId): Course[] {
  return rows.map(row => {
    const grpRows = stmts.groupsByCourseStmt.all(periodId, row.course_id) as unknown as GroupRow[];
    const schedMap = new Map<number, ScheduleSlot[]>();
    for (const g of grpRows) {
      const sRows = stmts.schedsByGroupStmt.all(g.group_id) as unknown as SchedRow[];
      schedMap.set(g.group_id, sRows.map(toScheduleSlot));
    }
    return {
      monHocId: row.course_id as CourseId,
      maMH: row.code,
      tenMH: row.name_vi,
      soTinChi: row.credits_label,
      bbTc: row.course_type,
      classGroups: grpRows.map(g => toClassGroup(g, schedMap))
    };
  });
}

function selectCatalogPageRows(
  stmts: DkmhQueryStmts,
  periodId: PeriodId,
  cleanQ: string,
  availOnly: boolean,
  page: number,
  pageSize: number
): { rows: CatalogRow[]; total: number; totalPages: number; safePage: number } {
  const likePattern = `%${cleanQ}%`;
  const countRow = cleanQ
    ? (availOnly ? stmts.countSearchAvailStmt.get(periodId, likePattern) : stmts.countSearchStmt.get(periodId, likePattern))
    : (availOnly ? stmts.countAvailStmt.get(periodId) : stmts.countAllStmt.get(periodId));
  const total = Number((countRow as { c: number }).c);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * pageSize;

  let rows: CatalogRow[];
  if (cleanQ) {
    rows = (availOnly
      ? stmts.pageSearchAvailStmt.all(periodId, likePattern, pageSize, offset)
      : stmts.pageSearchStmt.all(periodId, likePattern, pageSize, offset)) as unknown as CatalogRow[];
  } else {
    rows = (availOnly
      ? stmts.pageAvailStmt.all(periodId, pageSize, offset)
      : stmts.pageAllStmt.all(periodId, pageSize, offset)) as unknown as CatalogRow[];
  }
  return { rows, total, totalPages, safePage };
}

export function queryDkmhCatalog(
  stmts: DkmhQueryStmts,
  query: string,
  availOnly: boolean,
  page: number,
  pageSize: number,
  periodId: PeriodId
): DkmhCatalogPage {
  const cleanQ = normalizeSearchText(query);
  const meta = stmts.metaStmt.get(periodId, periodId) as { totalCourses: number; totalGroups: number };
  const { rows, total, totalPages, safePage } = selectCatalogPageRows(stmts, periodId, cleanQ, availOnly, page, pageSize);

  return {
    courses: hydrateCourses(stmts, rows, periodId),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalCourses: Number(meta.totalCourses),
    totalGroups: Number(meta.totalGroups),
    maxCredits: MAX_CREDITS
  };
}

export function queryStudentDkmhState(stmts: DkmhQueryStmts, studentId: StudentId, periodId: PeriodId): DkmhStateDto {
  const regRows = stmts.regsStmt.all(studentId, periodId) as Array<{
    reg_id: number; course_id: number; group_id: number; confirmed: number; created_at: string;
  }>;
  const registrations: RegistrationRecord[] = regRows.map(r => ({
    ketquaId: r.reg_id as KetquaId,
    monHocId: r.course_id as CourseId,
    nlmhId: r.group_id as GroupId,
    createdAt: r.created_at
  }));

  const courseRows: CatalogRow[] = [];
  for (const r of regRows) {
    const cat = stmts.catalogByCourseStmt.get(r.course_id) as CatalogRow | undefined;
    if (cat) courseRows.push(cat);
  }

  const histRows = stmts.historyStmt.all(studentId, periodId) as Array<{
    created_at: string; action: string; course_code: string; course_name: string; group_code: string; detail: string;
  }>;
  const history: HistoryEntry[] = histRows.map(h => ({
    time: h.created_at,
    action: h.action,
    maMH: h.course_code,
    tenMH: h.course_name,
    nhomLop: h.group_code,
    detail: h.detail
  }));

  const confirmed = regRows.length > 0 && regRows.every(r => r.confirmed === 1);
  return { registrations, registeredCourses: hydrateCourses(stmts, courseRows, periodId), history, confirmed, maxCredits: MAX_CREDITS };
}
