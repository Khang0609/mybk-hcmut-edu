import type { DatabaseSync } from 'node:sqlite';

export function initDkmhSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dkmh_periods (
      period_id INTEGER PRIMARY KEY,
      semester_id INTEGER NOT NULL,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      max_credits INTEGER NOT NULL DEFAULT 24,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS dkmh_groups (
      group_id INTEGER PRIMARY KEY,
      period_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      group_code TEXT NOT NULL,
      lecturer TEXT,
      language TEXT,
      registered_count INTEGER NOT NULL,
      max_slots INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_dkmh_groups_period_course
      ON dkmh_groups (period_id, course_id);

    CREATE TABLE IF NOT EXISTS dkmh_schedules (
      schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      day_of_week INTEGER,
      periods_mask TEXT,
      weeks_mask TEXT,
      room TEXT,
      campus TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_dkmh_schedules_group
      ON dkmh_schedules (group_id);

    CREATE TABLE IF NOT EXISTS dkmh_registrations (
      reg_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      period_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      group_id INTEGER NOT NULL,
      confirmed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (student_id, period_id, course_id)
    );
  `);
}
