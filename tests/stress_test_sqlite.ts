import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import { parseCourseDataset } from '../src/shared/parsers.ts';
import type { GroupId } from '../src/shared/types.ts';
import { createSqliteServer } from '../src/server/server.ts';

const CONCURRENCY = 300;
const raw = JSON.parse(fs.readFileSync('data/hk262_d2_courses.json', 'utf-8')) as unknown;
const dataset = parseCourseDataset(raw);

const availableGroupIds: GroupId[] = [];
let co2007GroupId: GroupId | null = null;

for (const c of dataset.courses) {
  for (const g of c.classGroups) {
    if (c.maMH === 'CO2007' && g.nhomLop === 'CC01_CC01') {
      co2007GroupId = g.nlmhId;
    } else if (g.daDangKy !== null && g.siSoToiDa !== null && g.daDangKy < g.siSoToiDa) {
      availableGroupIds.push(g.nlmhId);
    }
  }
}

async function runPool(total: number, concurrency: number, workerFn: (idx: number) => Promise<void>) {
  let next = 0;
  const latencies = new Array<number>(total);
  let errors = 0;

  async function worker(): Promise<void> {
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

const { srv, db } = createSqliteServer({ dbPath: 'data/stress_test.db', reset: true });

srv.listen(0, '127.0.0.1', async () => {
  const addr = srv.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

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

  const hotStats = await runPool(2000, CONCURRENCY, async (idx) => {
    const res = await fetch(`${baseUrl}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: `HOT_${idx}`, nlmhId: co2007GroupId })
    });
    await res.json();
  });
  console.log('SQLITE_HOT_GROUP_2000:', hotStats);

  if (co2007GroupId !== null) {
    const co2007Row = db.prepare('SELECT group_code, registered_count, max_slots FROM dkmh_groups WHERE group_id = ?').get(co2007GroupId);
    console.log('CO2007_FINAL_SEATS:', co2007Row);
  }

  const statsRes = await fetch(`${baseUrl}/api/stats`);
  console.log('SQLITE_SERVER_METRICS:', await statsRes.json());

  srv.close();
});
