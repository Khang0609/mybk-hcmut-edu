import fs from 'node:fs';
import { createSqliteServer } from '../server_sqlite.mjs';

const CONCURRENCY = 300;
const dataset = JSON.parse(fs.readFileSync('data/hk262_d2_courses.json', 'utf-8'));

const availableGroupIds = [];
let co2007GroupId = null;
let syntheticId = 90000000;

for (const c of dataset.courses || []) {
  for (const g of c.classGroups || []) {
    const id = g.nlmhId === null || g.nlmhId === undefined ? syntheticId++ : g.nlmhId;
    if (c.maMH === 'CO2007' && g.nhomLop === 'CC01_CC01') {
      co2007GroupId = id;
    } else if (typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number' && g.daDangKy < g.siSoToiDa) {
      availableGroupIds.push(id);
    }
  }
}

async function runPool(total, concurrency, workerFn) {
  let next = 0;
  const latencies = new Array(total);
  let errors = 0;

  async function worker() {
    while (true) {
      const idx = next++;
      if (idx >= total) break;
      const t0 = performance.now();
      try {
        await workerFn(idx);
      } catch {
        errors++;
      }
      latencies[idx] = performance.now() - t0;
    }
  }

  const tStart = performance.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const totalMs = performance.now() - tStart;
  latencies.sort((a, b) => a - b);

  return {
    total,
    concurrency,
    errors,
    totalMs: Math.round(totalMs),
    rps: Math.round((total / totalMs) * 1000),
    p50Ms: Math.round(latencies[Math.floor(total * 0.5)] || 0),
    p95Ms: Math.round(latencies[Math.floor(total * 0.95)] || 0),
    p99Ms: Math.round(latencies[Math.floor(total * 0.99)] || 0)
  };
}

const { srv, db } = createSqliteServer();

srv.listen(0, '127.0.0.1', async () => {
  const { port } = srv.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // Test 1: 15,000 students spread across available groups
  const spreadStats = await runPool(15000, CONCURRENCY, async (idx) => {
    const nlmhId = availableGroupIds[idx % availableGroupIds.length];
    const res = await fetch(`${baseUrl}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: `SV_${idx}`, nlmhId })
    });
    await res.json();
  });
  console.log('SQLITE_SPREAD_15000:', spreadStats);

  // Test 2: 2,000 students fighting for 1 remaining slot in CO2007 CC01_CC01 (39/40)
  const hotStats = await runPool(2000, CONCURRENCY, async (idx) => {
    const res = await fetch(`${baseUrl}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: `HOT_${idx}`, nlmhId: co2007GroupId })
    });
    await res.json();
  });
  console.log('SQLITE_HOT_GROUP_2000:', hotStats);

  const co2007Row = db.prepare('SELECT group_code, registered_count, max_slots FROM dkmh_groups WHERE group_id = ?').get(co2007GroupId);
  console.log('CO2007_FINAL_SEATS:', co2007Row);

  const statsRes = await fetch(`${baseUrl}/api/stats`);
  console.log('SQLITE_SERVER_METRICS:', await statsRes.json());

  srv.close();
});
