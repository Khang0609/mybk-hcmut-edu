import { Hono } from 'hono';
import type { DkmhService } from './dkmhService.ts';
import { createDkmhRoutes } from './routes/dkmhRoutes.ts';

export function createApiApp({ dkmhService }: { dkmhService: DkmhService }): Hono {
  const app = new Hono();

  app.use('/api/*', async (c, next) => {
    dkmhService.trackRequest();
    await next();
  });

  app.route('/api', createDkmhRoutes(dkmhService));

  app.notFound(c => {
    return c.json({ ok: false, code: 'ERROR', msg: 'Not found', message: 'Not found' }, 404);
  });

  return app;
}
