import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import EmbeddedPostgres from 'embedded-postgres';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
export async function freePort() {
  const server = createServer();
  await new Promise((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  return port;
}
export async function runNode(args, { env = {}, input, cwd = projectRoot } = {}) {
  return new Promise((done, reject) => {
    const child = spawn(process.execPath, args, {
      cwd,
      env: { ...process.env, ...env },
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (data) => {
      stdout += data;
    });
    child.stderr.on('data', (data) => {
      stderr += data;
    });
    child.once('error', reject);
    child.once('close', (code) => done({ code, stdout, stderr }));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
export async function withIsolatedPostgres(run) {
  const sandbox = await mkdtemp(join(tmpdir(), 'agroconecta-b1-'));
  if (
    dirname(resolve(sandbox)) !== resolve(tmpdir()) ||
    !basename(sandbox).startsWith('agroconecta-b1-')
  )
    throw new Error('Invalid sandbox');
  const port = await freePort();
  const password = randomBytes(24).toString('hex');
  const pg = new EmbeddedPostgres({
    databaseDir: join(sandbox, 'cluster'),
    port,
    user: 'b1_test',
    password,
    persistent: true,
    authMethod: 'scram-sha-256',
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', '127.0.0.1'],
    onLog: () => {},
    onError: () => {},
  });
  let initialized = false;
  const connections = [];
  try {
    await pg.initialise();
    initialized = true;
    await pg.start();
    await pg.createDatabase('b1_auth');
    const url = `postgresql://b1_test:${password}@127.0.0.1:${port}/b1_auth`;
    const migration = await runNode(
      [resolve(projectRoot, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
      {
        cwd: resolve(projectRoot, 'apps/api'),
        env: { DATABASE_URL: url },
      },
    );
    if (migration.code !== 0)
      throw new Error(
        `Test migration failed: ${migration.stderr.replaceAll(url, '[isolated database]')}`,
      );
    const connect = async () => {
      const db = pg.getPgClient('b1_auth', '127.0.0.1');
      await db.connect();
      connections.push(db);
      return db;
    };
    return await run({ url, connect, sandbox });
  } finally {
    for (const db of connections) await db.end();
    if (initialized) await pg.stop();
    const target = resolve(sandbox);
    if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('agroconecta-b1-'))
      throw new Error('Unsafe cleanup target');
    await rm(target, { recursive: true, force: true });
  }
}
