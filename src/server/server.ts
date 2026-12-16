import http from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { getRequestListener } from '@hono/node-server';
import { createApiApp } from './app.ts';
import { initDatabase } from './db.ts';
import { createDkmhService } from './dkmhService.ts';
import { createSqliteDkmhRepository } from './repositories/sqliteDkmhRepository.ts';
import { createSqlitePortalRepository } from './repositories/sqlitePortalRepository.ts';

export function createSqliteServer({
  dbPath = 'data/mybk.db',
  reset = false
}: { dbPath?: string; reset?: boolean } = {}): { srv: http.Server; db: DatabaseSync } {
  const db = initDatabase(dbPath, 'data/hk262_d2_courses.json', { reset });
  const dkmhRepo = createSqliteDkmhRepository(db);
  const portalRepo = createSqlitePortalRepository(db);
  const dkmhService = createDkmhService(dkmhRepo);
  const app = createApiApp({ dkmhService, portalRepo });

  const srv = http.createServer(getRequestListener(app.fetch));

  srv.on('close', () => {
    if (db.isOpen) db.close();
  });

  return { srv, db };
}
