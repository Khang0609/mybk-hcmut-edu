import { createSqliteServer } from '../../server_sqlite.ts';

const PORT = Number(process.env.PORT || 3000);
const DB_PATH = process.env.MYBK_DB_PATH || 'data/mybk.db';

const { srv } = createSqliteServer({ dbPath: DB_PATH, reset: false });

srv.listen(PORT, '127.0.0.1', () => {
  console.log(`MyBK Hono SQLite server listening on http://127.0.0.1:${PORT} (db=${DB_PATH})`);
});
