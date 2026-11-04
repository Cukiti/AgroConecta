import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID, randomBytes } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ''))
  throw new Error('Emulador loopback requerido');
const origin = 'http://127.0.0.1:8089';
const child = spawn(process.execPath, ['scripts/serve-production.cjs'], {
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: {
    ...process.env,
    NODE_ENV: 'test',
    PORT: '8089',
    DATABASE_PROVIDER: 'firestore',
    FIREBASE_PROJECT_ID: 'demo-agroconecta',
    FIREBASE_MEDIA_LOCAL_DIRECTORY: await mkdtemp(join(tmpdir(), 'agro-hosting-')),
    WEB_ORIGIN: origin,
    AUTH_COOKIE_NAME: '__session',
  },
});
let logs = '';
child.stdout.on('data', (b) => (logs += b));
child.stderr.on('data', (b) => (logs += b));
let browser;
try {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(logs);
    if (logs.includes('AgroConecta ready')) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.ok(logs.includes('AgroConecta ready'), logs);
  assert.equal((await fetch(origin + '/health')).status, 200);
  for (const path of ['/', '/productores', '/productos/' + randomUUID(), '/iniciar-sesion'])
    assert.equal((await fetch(origin + path)).status, 200, path);
  const email = `${randomUUID()}@example.test`,
    password = `Ensayo ${randomBytes(18).toString('hex')}`;
  assert.equal(
    (
      await fetch(origin + '/api/v1/auth/register', {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Ensayo de hosting', email, password, role: 'client' }),
      })
    ).status,
    201,
  );
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge',
    headless: true,
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const apiOrigins = new Set();
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) apiOrigins.add(new URL(r.url()).origin);
  });
  await page.goto(origin + '/iniciar-sesion');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.getByRole('heading', { name: 'Hola, Ensayo de hosting' }).waitFor();
  const cookies = await page.context().cookies();
  assert.ok(cookies.some((c) => c.name === '__session' && c.httpOnly));
  await page.reload();
  await page.getByRole('heading', { name: 'Hola, Ensayo de hosting' }).waitFor();
  assert.deepEqual([...apiOrigins], [origin]);
  assert.deepEqual(errors, []);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await page.waitForURL('**/iniciar-sesion');
  console.log(
    'PASS: Next + Nest en un origen, rutas SSR dinámicas, acceso, cookie __session, recarga y cierre; Edge headless sin revisión visual.',
  );
} finally {
  if (browser) await browser.close();
  child.kill();
}
