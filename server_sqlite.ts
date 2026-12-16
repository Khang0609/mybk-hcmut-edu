import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { parseRegisterPayload } from './src/shared/parsers.ts';
import { initDatabase } from './src/server/db.ts';
import { createDkmhService, type DkmhService } from './src/server/dkmhService.ts';

function sendJson(res: ServerResponse, status: number, obj: unknown): void {
  const buf = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': buf.length });
  res.end(buf);
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}') as unknown);
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function handleRequest(req: IncomingMessage, res: ServerResponse, dkmhService: DkmhService): Promise<void> {
  dkmhService.trackRequest();
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/stats') {
    sendJson(res, 200, dkmhService.getStats());
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/register') {
    let raw: unknown;
    try {
      raw = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { ok: false, code: 'ERROR', msg: 'Invalid JSON', message: 'Invalid JSON' });
      return;
    }
    const payload = parseRegisterPayload(raw);
    if (!payload) {
      sendJson(res, 400, { ok: false, code: 'ERROR', msg: 'Invalid payload', message: 'Invalid payload' });
      return;
    }
    const result = dkmhService.register(payload.studentId, payload.nlmhId);
    sendJson(res, result.status, result.body);
    return;
  }

  sendJson(res, 404, { ok: false, code: 'ERROR', msg: 'Not found', message: 'Not found' });
}

export function createSqliteServer({
  dbPath = 'data/dkmh_test.db',
  reset = true
}: { dbPath?: string; reset?: boolean } = {}): { srv: http.Server; db: DatabaseSync } {
  const db = initDatabase(dbPath, 'data/hk262_d2_courses.json', { reset });
  const dkmhService = createDkmhService(db);

  const srv = http.createServer((req, res) => {
    void handleRequest(req, res, dkmhService);
  });

  srv.on('close', () => {
    if (db.isOpen) db.close();
  });

  return { srv, db };
}
