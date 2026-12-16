import type { DatabaseSync } from 'node:sqlite';

export function initAcademicSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS semesters (
      semester_id INTEGER PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name_vi TEXT NOT NULL,
      is_current INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS courses (
      course_id INTEGER PRIMARY KEY,
      code TEXT NOT NULL,
      name_vi TEXT NOT NULL,
      credits REAL NOT NULL DEFAULT 0,
      course_type TEXT
    );

    CREATE TABLE IF NOT EXISTS curriculum_items (
      curriculum_code TEXT NOT NULL,
      course_id INTEGER NOT NULL,
      knowledge_block_id INTEGER,
      knowledge_block_name TEXT,
      is_mandatory INTEGER NOT NULL DEFAULT 1,
      required_credits REAL,
      recommended_sem INTEGER,
      PRIMARY KEY (curriculum_code, course_id)
    );
  `);
}
