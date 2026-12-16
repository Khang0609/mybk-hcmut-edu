import { Hono } from 'hono';
import { parseRegisterPayload } from '../../shared/parsers.ts';
import type { DkmhService } from '../dkmhService.ts';

export function createDkmhRoutes(dkmhService: DkmhService): Hono {
  const routes = new Hono();

  routes.get('/stats', c => {
    return c.json(dkmhService.getStats(), 200);
  });

  routes.post('/register', async c => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json({ ok: false, code: 'ERROR', msg: 'Invalid JSON', message: 'Invalid JSON' }, 400);
    }

    const payload = parseRegisterPayload(raw);
    if (!payload) {
      return c.json({ ok: false, code: 'ERROR', msg: 'Invalid payload', message: 'Invalid payload' }, 400);
    }

    const result = dkmhService.register(payload.studentId, payload.nlmhId);
    return c.json(result.body, result.status);
  });

  return routes;
}
