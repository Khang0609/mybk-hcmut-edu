import http from 'node:http';
import { initDatabase } from './src/server/db.mjs';
import { createDkmhService } from './src/server/dkmhService.mjs';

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
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function handleRequest(req, res, dkmhService) {
  dkmhService.trackRequest();
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/stats') {
    return sendJson(res, 200, dkmhService.getStats());
  }

  if (req.method === 'POST' && urlPath === '/api/register') {
    let payload;
    try {
      payload = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { ok: false, code: 'ERROR', msg: 'Invalid JSON', message: 'Invalid JSON' });
    }
    const result = dkmhService.register(payload.studentId, payload.nlmhId);
    return sendJson(res, result.status, result.body);
  }

  return sendJson(res, 404, { ok: false, code: 'ERROR', msg: 'Not found', message: 'Not found' });
}

export function createSqliteServer({ dbPath = 'data/dkmh_test.db', reset = true } = {}) {
  const db = initDatabase(dbPath, 'data/hk262_d2_courses.json', { reset });
  const dkmhService = createDkmhService(db);

  const srv = http.createServer((req, res) => {
    handleRequest(req, res, dkmhService);
  });

  srv.on('close', () => {
    if (db.isOpen) db.close();
  });

  return { srv, db };
}
