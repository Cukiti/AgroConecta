import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { config } from 'dotenv';

const root = fileURLToPath(new URL('../', import.meta.url));
config({ path: resolve(root, 'apps/api/.env'), quiet: true });
const url = new URL(process.env.DATABASE_URL);
if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
  throw new Error('db:start solo admite PostgreSQL local.');
}
const databaseDir = resolve(root, '.local/postgres-utf8');
const pg = new EmbeddedPostgres({
  databaseDir,
  port: Number(url.port || 5433),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  persistent: true,
  authMethod: 'scram-sha-256',
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-h', '127.0.0.1'],
});

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await pg.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

try {
  if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  try {
    const name = decodeURIComponent(url.pathname.slice(1));
    const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!result.rowCount) await pg.createDatabase(name);
  } finally {
    await client.end();
  }
  console.log(`DATABASE READY on 127.0.0.1:${url.port || 5433}`);
} catch (error) {
  console.error(error);
  await pg.stop().catch(() => {});
  process.exitCode = 1;
}
