import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { initAuthSchema } from './schemas/authSchema.mjs';
import { initAcademicSchema } from './schemas/academicSchema.mjs';
import { initDkmhSchema } from './schemas/dkmhSchema.mjs';
import { initRecordsSchema } from './schemas/recordsSchema.mjs';

const DEFAULT_SEMESTER_ID = 710;
const DEFAULT_PERIOD_ID = 791;

export function initDatabase(
  dbPath = 'data/dkmh_test.db',
  datasetPath = 'data/hk262_d2_courses.json',
  { reset = false } = {}
) {
  if (reset && fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  const db = new DatabaseSync(dbPath);

  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;');
  initAuthSchema(db);
  initAcademicSchema(db);
  initDkmhSchema(db);
  initRecordsSchema(db);

  const count = db.prepare('SELECT COUNT(*) AS c FROM courses').get().c;
  if (count === 0) seedInitialData(db, datasetPath);
  return db;
}

function seedInitialData(db, datasetPath) {
  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf-8'));
  const stmts = prepareSeedStmts(db);

  db.exec('BEGIN');
  stmts.insertSemester.run(DEFAULT_SEMESTER_ID, 'HK262', 'Học kỳ 2 / 2025-2026', 1);
  stmts.insertPeriod.run(DEFAULT_PERIOD_ID, DEFAULT_SEMESTER_ID, 'HK262_D2', 'Đợt 2 - Hiệu chỉnh ĐKMH', 24, 1);
  stmts.insertStudent.run('2550299', '2550299', 'Sinh viên thử nghiệm', '2550299@hcmut.edu.vn');
  seedCourseCatalog(dataset.courses || [], stmts);
  db.exec('COMMIT');
}

function prepareSeedStmts(db) {
  return {
    insertSemester: db.prepare('INSERT OR IGNORE INTO semesters (semester_id, code, name_vi, is_current) VALUES (?, ?, ?, ?)'),
    insertPeriod: db.prepare('INSERT OR IGNORE INTO dkmh_periods (period_id, semester_id, code, name, max_credits, is_active) VALUES (?, ?, ?, ?, ?, ?)'),
    insertStudent: db.prepare('INSERT OR IGNORE INTO students (student_id, code, full_name, org_email) VALUES (?, ?, ?, ?)'),
    insertCourse: db.prepare('INSERT OR IGNORE INTO courses (course_id, code, name_vi, credits, course_type) VALUES (?, ?, ?, ?, ?)'),
    insertGroup: db.prepare('INSERT INTO dkmh_groups (group_id, period_id, course_id, group_code, lecturer, language, registered_count, max_slots) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    insertSched: db.prepare('INSERT INTO dkmh_schedules (group_id, day_of_week, periods_mask, weeks_mask, room, campus) VALUES (?, ?, ?, ?, ?, ?)')
  };
}

function seedGroupSchedules(schedules, groupId, insertSched) {
  for (const s of schedules) {
    const dayMatch = String(s.thu || '').match(/(\d)/);
    insertSched.run(groupId, dayMatch ? Number(dayMatch[1]) : null, s.tiet || null, s.tuanHoc || null, s.phong || null, s.cs || null);
  }
}

function seedCourseCatalog(courses, stmts) {
  let syntheticId = 90000000;
  for (const course of courses) {
    stmts.insertCourse.run(course.monHocId, course.maMH, course.tenMH, parseFloat(course.soTinChi) || 0, course.bbTc || null);
    for (const grp of course.classGroups || []) {
      const groupId = grp.nlmhId ?? syntheticId++;
      const reg = typeof grp.daDangKy === 'number' ? grp.daDangKy : 0;
      const max = typeof grp.siSoToiDa === 'number' ? grp.siSoToiDa : 80;
      stmts.insertGroup.run(groupId, DEFAULT_PERIOD_ID, course.monHocId, grp.nhomLop, grp.giangVien || null, grp.ngonNgu || null, reg, max);
      seedGroupSchedules(grp.schedules || [], groupId, stmts.insertSched);
    }
  }
}
