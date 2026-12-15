import http from 'node:http';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = 'dkmh_test.db';

export function createSqliteServer() {
  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE class_groups (
      nlmh_id INTEGER PRIMARY KEY,
      mon_hoc_id INTEGER NOT NULL,
      ma_mh TEXT NOT NULL,
      nhom_lop TEXT NOT NULL,
      registered INTEGER NOT NULL,
      max_slots INTEGER NOT NULL
    );

    CREATE TABLE registrations (
      student_id TEXT NOT NULL,
      mon_hoc_id INTEGER NOT NULL,
      nlmh_id INTEGER NOT NULL,
      PRIMARY KEY (student_id, mon_hoc_id)
    );
  `);

  const dataset = JSON.parse(fs.readFileSync('hk262_d2_courses.json', 'utf-8'));
  const insertGroup = db.prepare(
    'INSERT INTO class_groups (nlmh_id, mon_hoc_id, ma_mh, nhom_lop, registered, max_slots) VALUES (?, ?, ?, ?, ?, ?)'
  );

  let syntheticId = 90000000;
  db.exec('BEGIN');
  for (const course of dataset.courses || []) {
    for (const grp of course.classGroups || []) {
      const id = grp.nlmhId === null || grp.nlmhId === undefined ? syntheticId++ : grp.nlmhId;
      const reg = typeof grp.daDangKy === 'number' ? grp.daDangKy : 0;
      const max = typeof grp.siSoToiDa === 'number' ? grp.siSoToiDa : 80;
      insertGroup.run(id, course.monHocId, course.maMH, grp.nhomLop, reg, max);
    }
  }
  db.exec('COMMIT');

  const getGroupStmt = db.prepare('SELECT mon_hoc_id, registered, max_slots FROM class_groups WHERE nlmh_id = ?');
  const insertRegStmt = db.prepare('INSERT INTO registrations (student_id, mon_hoc_id, nlmh_id) VALUES (?, ?, ?)');
  const incSeatStmt = db.prepare(
    'UPDATE class_groups SET registered = registered + 1 WHERE nlmh_id = ? AND registered < max_slots'
  );

  const metrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dbErrors: 0 };

  function sendJson(res, status, obj) {
    const buf = Buffer.from(JSON.stringify(obj));
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': buf.length });
    res.end(buf);
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}')); }
        catch (e) { reject(e); }
      });
      req.on('error', reject);
    });
  }

  const srv = http.createServer(async (req, res) => {
    metrics.totalRequests++;
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/stats') {
      return sendJson(res, 200, metrics);
    }

    if (req.method === 'POST' && urlPath === '/api/register') {
      try {
        const { studentId, nlmhId } = await readJsonBody(req);
        const id = Number(nlmhId);
        const grp = getGroupStmt.get(id);
        if (!grp) return sendJson(res, 404, { code: 'ERROR', msg: 'Group not found' });

        db.exec('BEGIN IMMEDIATE');
        try {
          insertRegStmt.run(studentId, grp.mon_hoc_id, id);
          const upd = incSeatStmt.run(id);
          if (upd.changes === 0) {
            db.exec('ROLLBACK');
            metrics.registerFull++;
            return sendJson(res, 409, { code: 'ERROR', msg: 'Class full' });
          }
          db.exec('COMMIT');
          metrics.registerOk++;
          return sendJson(res, 200, { code: 'SUCCESS' });
        } catch (err) {
          try { db.exec('ROLLBACK'); } catch {}
          if (String(err.message).includes('UNIQUE') || String(err.message).includes('PRIMARY KEY')) {
            metrics.registerDup++;
            return sendJson(res, 409, { code: 'ERROR', msg: 'Duplicate course' });
          }
          metrics.dbErrors++;
          return sendJson(res, 500, { code: 'ERROR', msg: err.message });
        }
      } catch {
        return sendJson(res, 400, { code: 'ERROR', msg: 'Invalid JSON' });
      }
    }

    return sendJson(res, 404, { code: 'ERROR', msg: 'Not found' });
  });

  srv.on('close', () => {
    try { db.close(); } catch {}
  });

  return { srv, db };
}
