import type { DatabaseSync } from 'node:sqlite';

export function initAuthSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      student_id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      org_email TEXT,
      personal_email TEXT,
      class_code TEXT,
      major_code TEXT,
      curriculum_code TEXT,
      cohort_year INTEGER,
      status_code TEXT NOT NULL DEFAULT 'ACTIVE',
      scopes TEXT,
      profile_json TEXT
    );

    CREATE TABLE IF NOT EXISTS student_records (
      record_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      record_type TEXT NOT NULL,
      semester_code TEXT,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_student_records_owner
      ON student_records (student_id, record_type);
  `);
}
