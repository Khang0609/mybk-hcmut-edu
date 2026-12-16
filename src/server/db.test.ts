import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import { createSqliteServer } from '../../server_sqlite.ts';

test('13-table schema initializes, seeds courses, and registers via HTTP', async () => {
  const tmpDb = 'data/tmp_db_test.db';
  const { srv, db } = createSqliteServer({ dbPath: tmpDb, reset: true });

  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all() as Array<{ name: string }>;

    assert.equal(tables.length, 13);
    const coursesCount = db.prepare('SELECT COUNT(*) AS c FROM courses').get() as { c: number };
    const groupsCount = db.prepare('SELECT COUNT(*) AS c FROM dkmh_groups').get() as { c: number };
    assert.equal(coursesCount.c, 1719);
    assert.equal(groupsCount.c, 4797);

    await new Promise<void>(resolve => srv.listen(0, '127.0.0.1', () => resolve()));
    const addr = srv.address() as AddressInfo;
    const base = `http://127.0.0.1:${addr.port}`;
    const first = db.prepare('SELECT group_id FROM dkmh_groups WHERE registered_count < max_slots LIMIT 1').get() as {
      group_id: number;
    };

    const res = await fetch(`${base}/api/register`, {
      method: 'POST',
      body: JSON.stringify({ studentId: '2550299', nlmhId: first.group_id })
    });
    const body = (await res.json()) as { ok: boolean };

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);

    const profRes = await fetch(`${base}/api/profile/2550299`);
    const profBody = (await profRes.json()) as { ok: boolean; data: { fullName: string; classCode: string } };
    assert.equal(profRes.status, 200);
    assert.equal(profBody.data.fullName, 'TRẦN NGUYÊN KHANG');
    assert.equal(profBody.data.classCode, 'CC25KTM1');

    const svcRes = await fetch(`${base}/api/services/2550299`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceType: 'TRANSCRIPT', semester: '20261', note: 'Test request' })
    });
    const svcBody = (await svcRes.json()) as { ok: boolean; data: { requestId: number } };
    assert.equal(svcRes.status, 201);
    assert.equal(svcBody.ok, true);
  } finally {
    await new Promise<void>(resolve => srv.close(() => resolve()));
    for (const suffix of ['', '-shm', '-wal']) {
      fs.rmSync(`${tmpDb}${suffix}`, { force: true });
    }
  }
});
