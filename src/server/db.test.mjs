import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSqliteServer } from '../../server_sqlite.mjs';

test('13-table schema initializes, seeds courses, and registers via HTTP', async () => {
  const tmpDb = 'data/tmp_db_test.db';
  const { srv, db } = createSqliteServer({ dbPath: tmpDb, reset: true });

  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map(r => r.name);

    assert.equal(tables.length, 13);
    assert.equal(db.prepare('SELECT COUNT(*) AS c FROM courses').get().c, 1719);
    assert.equal(db.prepare('SELECT COUNT(*) AS c FROM dkmh_groups').get().c, 4797);

    await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${srv.address().port}`;
    const first = db.prepare('SELECT group_id FROM dkmh_groups WHERE registered_count < max_slots LIMIT 1').get();

    const res = await fetch(`${base}/api/register`, {
      method: 'POST',
      body: JSON.stringify({ studentId: '2550299', nlmhId: first.group_id })
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
  } finally {
    await new Promise(resolve => srv.close(resolve));
    for (const suffix of ['', '-shm', '-wal']) {
      fs.rmSync(`${tmpDb}${suffix}`, { force: true });
    }
  }
});
