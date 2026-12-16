import type { DatabaseSync } from 'node:sqlite';

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some(c => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function initDkmhCatalogTables(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dkmh_periods (
      period_id INTEGER PRIMARY KEY,
      semester_id INTEGER NOT NULL,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      max_credits INTEGER NOT NULL DEFAULT 24,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS dkmh_course_catalog (
      course_id INTEGER PRIMARY KEY,
      period_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name_vi TEXT NOT NULL,
      search_text TEXT NOT NULL,
      credits REAL NOT NULL DEFAULT 0,
      credits_label TEXT NOT NULL DEFAULT '0',
      course_type TEXT NOT NULL DEFAULT '',
      available_groups INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_dkmh_catalog_period_code
      ON dkmh_course_catalog (period_id, code);

    CREATE INDEX IF NOT EXISTS idx_dkmh_catalog_avail
      ON dkmh_course_catalog (period_id, available_groups);

    CREATE TABLE IF NOT EXISTS dkmh_groups (
      group_id INTEGER PRIMARY KEY,
      period_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      group_code TEXT NOT NULL,
      lecturer TEXT,
      language TEXT,
      nhom_lt TEXT,
      nhom_bt TEXT,
      gv_bttn TEXT,
      si_so_lt TEXT,
      registered_count INTEGER NOT NULL,
      max_slots INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_dkmh_groups_period_course
      ON dkmh_groups (period_id, course_id);
  `);
}

function initDkmhScheduleAndRegTables(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dkmh_schedules (
      schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      day_of_week INTEGER,
      day_label TEXT,
      periods_mask TEXT,
      weeks_mask TEXT,
      room TEXT,
      campus TEXT,
      bt_tn TEXT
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

    CREATE INDEX IF NOT EXISTS idx_dkmh_reg_student_period
      ON dkmh_registrations (student_id, period_id);

    CREATE TABLE IF NOT EXISTS dkmh_history (
      history_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      period_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      action TEXT NOT NULL,
      course_code TEXT NOT NULL,
      course_name TEXT NOT NULL,
      group_code TEXT NOT NULL,
      detail TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_dkmh_history_owner
      ON dkmh_history (student_id, period_id, history_id DESC);
  `);
}

export function initDkmhSchema(db: DatabaseSync): void {
  initDkmhCatalogTables(db);
  initDkmhScheduleAndRegTables(db);

  ensureColumn(db, 'dkmh_groups', 'nhom_lt', 'TEXT');
  ensureColumn(db, 'dkmh_groups', 'nhom_bt', 'TEXT');
  ensureColumn(db, 'dkmh_groups', 'gv_bttn', 'TEXT');
  ensureColumn(db, 'dkmh_groups', 'si_so_lt', 'TEXT');
  ensureColumn(db, 'dkmh_schedules', 'day_label', 'TEXT');
  ensureColumn(db, 'dkmh_schedules', 'bt_tn', 'TEXT');
}
