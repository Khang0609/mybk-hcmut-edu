import http from 'node:http';
import fs from 'node:fs';
import { createServer } from './server.js';

const TOTAL_STUDENTS = 15000;
const CONCURRENCY = 300; // concurrent keep-alive sockets

const dataset = JSON.parse(fs.readFileSync('hk262_d2_courses.json', 'utf-8'));
const availableGroupIds = [];
let syntheticId = 90000000;
for (const c of dataset.courses || []) {
  for (const g of c.classGroups || []) {
    const id = g.nlmhId === null || g.nlmhId === undefined ? syntheticId++ : g.nlmhId;
    if (typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number' && g.daDangKy < g.siSoToiDa) {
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

const srv = createServer();
const agent = new http.Agent({ keepAlive: true, maxSockets: CONCURRENCY });

srv.listen(0, '127.0.0.1', async () => {
  const { port } = srv.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`Running stress test: ${TOTAL_STUDENTS} students (concurrency=${CONCURRENCY})...`);

  // Phase 1: 15,000 students opening the app shell (index.html)
  const readStats = await runPool(TOTAL_STUDENTS, CONCURRENCY, async () => {
    const res = await fetch(`${baseUrl}/index.html`, { dispatcher: undefined });
    await res.arrayBuffer();
  });
  console.log('PHASE_1_READ_SHELL_15000:', readStats);

  // Phase 2: 15,000 students concurrently hitting POST /api/register across available groups
  const writeStats = await runPool(TOTAL_STUDENTS, CONCURRENCY, async (idx) => {
    const nlmhId = availableGroupIds[idx % availableGroupIds.length];
    const res = await fetch(`${baseUrl}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: `SV_${idx}`, nlmhId })
    });
    await res.json();
  });
  console.log('PHASE_2_WRITE_REGISTER_15000:', writeStats);

  const statsRes = await fetch(`${baseUrl}/api/stats`);
  console.log('SERVER_METRICS:', await statsRes.json());

  agent.destroy();
  srv.close();
});
