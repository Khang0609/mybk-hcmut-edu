import { Hono } from 'hono';
import type { DkmhService } from './dkmhService.ts';
import type { PortalRepository } from './repositories/portalRepository.ts';
import { createDkmhRoutes } from './routes/dkmhRoutes.ts';
import { createPortalRoutes } from './routes/portalRoutes.ts';

export function createApiApp({
  dkmhService,
  portalRepo
}: {
  dkmhService: DkmhService;
  portalRepo?: PortalRepository;
}): Hono {
  const app = new Hono();

  app.use('/api/*', async (c, next) => {
    dkmhService.trackRequest();
    await next();
  });

  app.route('/api', createDkmhRoutes(dkmhService));
  if (portalRepo) {
    app.route('/api', createPortalRoutes(portalRepo));
  }

  app.notFound(c => {
    return c.json({ ok: false, code: 'ERROR', msg: 'Not found', message: 'Not found' }, 404);
  });

  return app;
}
