import type { DatabaseSync } from 'node:sqlite';

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some(c => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function initRecordsSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS student_enrollments (
      enrollment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      semester_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      group_id INTEGER,
      credits REAL NOT NULL DEFAULT 0,
      process_score REAL,
      final_score REAL,
      letter_grade TEXT,
      gpa_point REAL,
      is_passed INTEGER,
      components_json TEXT,
      status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      UNIQUE (student_id, semester_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS exam_schedules (
      exam_id INTEGER PRIMARY KEY AUTOINCREMENT,
      semester_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      course_code TEXT,
      course_name TEXT,
      group_id INTEGER,
      group_code TEXT,
      exam_type TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      start_time TEXT,
      duration_min INTEGER,
      room TEXT
    );

    CREATE TABLE IF NOT EXISTS tuition_invoices (
      invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      semester_id INTEGER NOT NULL,
      total_credits REAL NOT NULL DEFAULT 0,
      amount_due INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'UNPAID',
      items_json TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE (student_id, semester_id)
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      request_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      service_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SUBMITTED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  ensureColumn(db, 'exam_schedules', 'course_code', 'TEXT');
  ensureColumn(db, 'exam_schedules', 'course_name', 'TEXT');
  ensureColumn(db, 'exam_schedules', 'group_code', 'TEXT');
}
