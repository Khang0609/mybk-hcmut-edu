import { Hono } from 'hono';
import {
  parseRegisterPayload,
  parseStudentBodyPayload,
  parseSwitchPayload,
  toKetquaId,
  toStudentId
} from '../../shared/parsers.ts';
import type { DkmhService } from '../dkmhService.ts';

async function readJsonBody(req: { json: () => Promise<unknown> }): Promise<{ ok: true; data: unknown } | { ok: false }> {
  try {
    return { ok: true, data: await req.json() };
  } catch {
    return { ok: false };
  }
}

function registerReadRoutes(routes: Hono, dkmhService: DkmhService): void {
  routes.get('/stats', c => c.json(dkmhService.getStats(), 200));

  routes.get('/dkmh/courses', c => {
    const q = c.req.query('q') ?? '';
    const availOnly = c.req.query('availOnly') === '1' || c.req.query('availOnly') === 'true';
    const rawPage = Number(c.req.query('page') ?? 1);
    const rawPageSize = Number(c.req.query('pageSize') ?? 50);
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const pageSize = Number.isInteger(rawPageSize) && rawPageSize > 0 ? Math.min(rawPageSize, 100) : 50;
    return c.json({ ok: true, code: 'OK', data: dkmhService.searchCatalog(q, availOnly, page, pageSize) }, 200);
  });

  routes.get('/dkmh/registrations/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    return c.json({ ok: true, code: 'OK', data: dkmhService.getStudentState(studentId) }, 200);
  });
}

function registerMutationRoutes(routes: Hono, dkmhService: DkmhService): void {
  routes.post('/register', async c => {
    const parsed = await readJsonBody(c.req);
    if (!parsed.ok) return c.json({ ok: false, code: 'ERROR', message: 'Invalid JSON' }, 400);
    const payload = parseRegisterPayload(parsed.data);
    if (!payload) return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    const result = dkmhService.register(payload.studentId, payload.nlmhId, payload.checkConflict);
    return c.json(result.body, result.status);
  });

  routes.post('/dkmh/switch', async c => {
    const parsed = await readJsonBody(c.req);
    if (!parsed.ok) return c.json({ ok: false, code: 'ERROR', message: 'Invalid JSON' }, 400);
    const payload = parseSwitchPayload(parsed.data);
    if (!payload) return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    const result = dkmhService.switchGroup(payload.studentId, payload.ketquaId, payload.nlmhId, payload.checkConflict);
    return c.json(result.body, result.status);
  });

  routes.delete('/dkmh/registrations/:studentId/:ketquaId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    const ketquaId = toKetquaId(c.req.param('ketquaId'));
    if (!studentId || ketquaId === null) {
      return c.json({ ok: false, code: 'ERROR', message: 'Invalid parameters' }, 400);
    }
    const result = dkmhService.cancel(studentId, ketquaId);
    return c.json(result.body, result.status);
  });

  routes.post('/dkmh/confirm', async c => {
    const parsed = await readJsonBody(c.req);
    if (!parsed.ok) return c.json({ ok: false, code: 'ERROR', message: 'Invalid JSON' }, 400);
    const payload = parseStudentBodyPayload(parsed.data);
    if (!payload) return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    const result = dkmhService.confirm(payload.studentId);
    return c.json(result.body, result.status);
  });

  routes.post('/dkmh/reset', async c => {
    const parsed = await readJsonBody(c.req);
    if (!parsed.ok) return c.json({ ok: false, code: 'ERROR', message: 'Invalid JSON' }, 400);
    const payload = parseStudentBodyPayload(parsed.data);
    if (!payload) return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    const result = dkmhService.reset(payload.studentId);
    return c.json(result.body, result.status);
  });
}

export function createDkmhRoutes(dkmhService: DkmhService): Hono {
  const routes = new Hono();
  registerReadRoutes(routes, dkmhService);
  registerMutationRoutes(routes, dkmhService);
  return routes;
}
