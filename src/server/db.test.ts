import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import { createSqliteServer } from './server.ts';

function cleanupDb(path: string): void {
  for (const suffix of ['', '-shm', '-wal']) {
    fs.rmSync(`${path}${suffix}`, { force: true });
  }
}

async function withServer(dbPath: string, reset: boolean, fn: (baseUrl: string, tableCount: number) => Promise<void>): Promise<void> {
  const { srv, db } = createSqliteServer({ dbPath, reset });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    await new Promise<void>(resolve => srv.listen(0, '127.0.0.1', () => resolve()));
    const addr = srv.address() as AddressInfo;
    await fn(`http://127.0.0.1:${addr.port}`, tables.length);
  } finally {
    await new Promise<void>(resolve => srv.close(() => resolve()));
  }
}

function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

test('SQLite schema & DKMH HTTP lifecycle: search, register, duplicate, switch, confirm, cancel', async () => {
  const tmpDb = 'data/tmp_dkmh_test.db';
  cleanupDb(tmpDb);
  try {
    await withServer(tmpDb, true, async (base, tableCount) => {
      assert.equal(tableCount, 15);
      const catRes = await fetch(`${base}/api/dkmh/courses?q=CO2007&page=1&pageSize=10`);
      const cat = (await catRes.json()) as { data: { courses: Array<{ maMH: string; classGroups: Array<{ nlmhId: number }> }>; totalCourses: number; totalGroups: number } };
      assert.equal(catRes.status, 200);
      assert.equal(cat.data.totalCourses, 1719);
      assert.equal(cat.data.totalGroups, 4797);

      const co2007 = cat.data.courses.find(c => c.maMH === 'CO2007');
      assert.ok(co2007 && co2007.classGroups.length >= 2);
      const grp1 = co2007.classGroups[0]!.nlmhId;
      const grp2 = co2007.classGroups[1]!.nlmhId;

      assert.equal((await postJson(`${base}/api/register`, { studentId: '2550299', nlmhId: grp1 })).status, 200);
      assert.equal((await postJson(`${base}/api/register`, { studentId: '2550299', nlmhId: grp2 })).status, 409);

      const state = (await (await fetch(`${base}/api/dkmh/registrations/2550299`)).json()) as { data: { registrations: Array<{ ketquaId: number }> } };
      const ketquaId = state.data.registrations[0]!.ketquaId;

      assert.equal((await postJson(`${base}/api/dkmh/switch`, { studentId: '2550299', ketquaId, nlmhId: grp2 })).status, 200);
      assert.equal((await postJson(`${base}/api/dkmh/confirm`, { studentId: '2550299' })).status, 200);
      assert.equal((await fetch(`${base}/api/dkmh/registrations/2550299/${ketquaId}`, { method: 'DELETE' })).status, 200);
    });
  } finally {
    cleanupDb(tmpDb);
  }
});

test('Portal API: dynamic GPA calculation, input validation, and persistence across restarts', async () => {
  const tmpDb = 'data/tmp_portal_test.db';
  cleanupDb(tmpDb);
  try {
    await withServer(tmpDb, true, async base => {
      const grades = (await (await fetch(`${base}/api/grades/2550299`)).json()) as {
        data: { gpa4: number; avg10: number; earnedCredits: number; requiredCredits: number };
      };
      assert.equal(grades.data.gpa4, 3.32);
      assert.equal(grades.data.avg10, 7.94);
      assert.equal(grades.data.earnedCredits, 39);
      assert.equal(grades.data.requiredCredits, 119);

      const badPatch = await fetch(`${base}/api/profile/2550299`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personalEmail: 'bad-email', phone: '12' })
      });
      assert.equal(badPatch.status, 400);

      const okPatch = await fetch(`${base}/api/profile/2550299`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personalEmail: 'updated@example.com', phone: '0909123456' })
      });
      assert.equal(okPatch.status, 200);
    });

    await withServer(tmpDb, false, async base => {
      const prof = (await (await fetch(`${base}/api/profile/2550299`)).json()) as {
        data: { personalEmail: string; phone: string };
      };
      assert.equal(prof.data.personalEmail, 'updated@example.com');
      assert.equal(prof.data.phone, '0909123456');
    });
  } finally {
    cleanupDb(tmpDb);
  }
});
