import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { withIsolatedPostgres, projectRoot, runNode } from './testing/postgres.mjs';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { Controller, Module, Get, UseGuards } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { AuthModule } = require('../apps/api/dist/auth/auth.module.js');
const { AuthClock, AUTH_POLICY, authSettings } = require('../apps/api/dist/auth/auth.settings.js');
const { SessionGuard, Roles, ProducerWrite } = require('../apps/api/dist/auth/auth.guards.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { authResponseSchema } = require('@agroconecta/contracts');
const argon2 = require('argon2');

test(
  'B1 HTTP con PostgreSQL real: identidad, sesión, CSRF, roles y alta interna',
  { timeout: 180000 },
  async (t) => {
    await withIsolatedPostgres(async ({ url, connect }) => {
      const previous = {
        DATABASE_URL: process.env.DATABASE_URL,
        WEB_ORIGIN: process.env.WEB_ORIGIN,
        AUTH_CSRF_SECRET: process.env.AUTH_CSRF_SECRET,
      };
      const origin = 'http://127.0.0.1:41999';
      Object.assign(process.env, {
        DATABASE_URL: url,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
      });
      class Probe {
        admin() {
          return { allowed: true };
        }
        producer() {
          return { allowed: true };
        }
      }
      Controller('probe')(Probe);
      for (const [name, decorator] of [
        ['admin', Roles('admin')],
        ['producer', ProducerWrite()],
      ]) {
        const descriptor = Object.getOwnPropertyDescriptor(Probe.prototype, name);
        Get(name)(Probe.prototype, name, descriptor);
        UseGuards(SessionGuard)(Probe.prototype, name, descriptor);
        decorator(Probe.prototype, name, descriptor);
      }
      class TestApp {}
      Module({ imports: [AppModule, AuthModule], controllers: [Probe] })(TestApp);
      const app = await NestFactory.create(TestApp, { logger: false, bodyParser: false });
      configureHttp(app);
      let now = Date.now();
      app.get(AuthClock).now = () => new Date(now);
      await app.listen(0, '127.0.0.1');
      const base = await app.getUrl();
      const db = await connect();
      const password = `Test phrase ${randomBytes(16).toString('hex')}`;
      const client = {
        name: 'Cliente de prueba',
        email: 'client@example.com',
        password,
        role: 'client',
      };
      const producer = {
        name: 'Productor de prueba',
        email: 'producer@example.com',
        password,
        role: 'producer',
        producer: { businessName: 'Finca de prueba', location: 'Zona de prueba' },
      };
      const request = (path, { body, cookie, csrf, headers = {} } = {}) =>
        fetch(`${base}${path.startsWith('/probe') ? path : '/api/v1/auth' + path}`, {
          method: body === undefined ? 'GET' : 'POST',
          headers: {
            ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json' }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
            ...headers,
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      async function login(account = client, cookie) {
        const response = await request('/login', {
          body: { email: account.email, password: account.password },
          cookie,
        });
        assert.equal(response.status, 200);
        const data = authResponseSchema.parse(await response.json());
        return {
          response,
          data,
          cookie: response.headers
            .getSetCookie()
            .find((entry) => entry.startsWith('agroconecta_session='))
            .split(';')[0],
          csrf: data.meta.csrfToken,
        };
      }
      try {
        await t.test(
          'registro client/productor, Argon2id y estado inicial pendiente sin sesión automática',
          async () => {
            for (const account of [client, producer]) {
              const response = await request('/register', { body: account });
              assert.equal(response.status, 201);
              assert.equal(response.headers.has('set-cookie'), false);
              assert.equal((await response.json()).data.role, account.role);
            }
            const row = (
              await db.query('SELECT * FROM "User" WHERE "emailCanonical"=$1', [producer.email])
            ).rows[0];
            assert.ok(row.passwordHash.startsWith('$argon2id$'));
            assert.ok(await argon2.verify(row.passwordHash, password));
            const profile = (
              await db.query('SELECT * FROM "ProducerProfile" WHERE "userId"=$1', [row.id])
            ).rows[0];
            assert.equal(profile.approvalStatus, 'pending');
            assert.equal((await request('/me')).status, 401);
          },
        );
        await t.test(
          'no rol admin público ni inyección; duplicado concurrente solo crea una cuenta',
          async () => {
            for (const input of [
              { ...client, role: 'admin' },
              { ...producer, approvalStatus: 'approved' },
              { ...producer, producer: undefined },
            ])
              assert.equal((await request('/register', { body: input })).status, 400);
            const race = { ...client, email: ' Race@Example.com ' };
            const results = await Promise.all([
              request('/register', { body: race }),
              request('/register', { body: race }),
            ]);
            assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
            assert.equal(
              (
                await db.query(
                  `SELECT count(*)::int AS n FROM "User" WHERE "emailCanonical"='race@example.com'`,
                )
              ).rows[0].n,
              1,
            );
          },
        );
        await t.test(
          'fallo de perfil revierte realmente la cuenta en el endpoint de registro',
          async () => {
            await db.query(
              `CREATE FUNCTION b1_test_profile_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."businessName"='B1_ROLLBACK_FIXTURE' THEN RAISE EXCEPTION 'fixture failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER b1_fixture BEFORE INSERT ON "ProducerProfile" FOR EACH ROW EXECUTE FUNCTION b1_test_profile_failure();`,
            );
            const response = await request('/register', {
              body: {
                ...producer,
                email: 'rollback-b1@example.com',
                producer: { businessName: 'B1_ROLLBACK_FIXTURE', location: 'Prueba' },
              },
            });
            assert.equal(response.status, 500);
            assert.equal(JSON.stringify(await response.json()).includes('fixture failure'), false);
            assert.equal(
              (
                await db.query(
                  `SELECT count(*)::int AS n FROM "User" WHERE "emailCanonical"='rollback-b1@example.com'`,
                )
              ).rows[0].n,
              0,
            );
          },
        );
        await t.test(
          'sesión opaca en cookie y hash persistido; me no filtra credenciales',
          async () => {
            const auth = await login();
            const header = auth.response.headers.getSetCookie()[0];
            for (const part of ['HttpOnly', 'SameSite=Lax', 'Path=/api/v1', 'Max-Age=28800'])
              assert.ok(header.includes(part));
            const token = auth.cookie.split('=')[1];
            const hash = createHash('sha256').update(token).digest('hex');
            assert.notEqual(hash, token);
            assert.equal(
              (
                await db.query('SELECT count(*)::int AS n FROM "Session" WHERE "tokenHash"=$1', [
                  hash,
                ])
              ).rows[0].n,
              1,
            );
            const response = await request('/me', { cookie: auth.cookie });
            assert.equal(response.status, 200);
            assert.equal(response.headers.get('cache-control'), 'no-store');
            const text = await response.text();
            for (const forbidden of ['passwordHash', 'tokenHash', 'credentialVersion', password])
              assert.equal(text.includes(forbidden), false);
            assert.equal(authResponseSchema.parse(JSON.parse(text)).data.role, 'client');
            assert.equal(auth.response.headers.get('access-control-allow-origin'), origin);
            assert.equal(auth.response.headers.get('access-control-allow-credentials'), 'true');
          },
        );
        await t.test(
          'origen, formato y CSRF se validan en servidor; logout revoca y rota al entrar',
          async () => {
            const a = await login();
            const b = await login(client, a.cookie);
            assert.notEqual(a.cookie, b.cookie);
            assert.equal((await request('/me', { cookie: a.cookie })).status, 401);
            assert.equal(
              (await request('/session/activity', { body: {}, cookie: b.cookie })).status,
              403,
            );
            assert.equal(
              (await request('/session/activity', { body: {}, cookie: b.cookie, csrf: a.csrf }))
                .status,
              403,
            );
            assert.equal(
              (
                await request('/logout', {
                  body: {},
                  cookie: b.cookie,
                  csrf: b.csrf,
                  headers: { Origin: 'https://evil.example' },
                })
              ).status,
              403,
            );
            assert.equal(
              (await request('/login', { body: {}, headers: { 'Content-Type': 'text/plain' } }))
                .status,
              415,
            );
            assert.equal((await request('/me', { cookie: b.cookie })).status, 200);
            const response = await request('/logout', { body: {}, cookie: b.cookie, csrf: b.csrf });
            assert.equal(response.status, 204);
            assert.ok(response.headers.get('set-cookie').includes('1970'));
            assert.equal((await request('/me', { cookie: b.cookie })).status, 401);
            assert.equal((await request('/logout', { body: {} })).status, 204);
          },
        );
        await t.test(
          'lecturas de fondo no renuevan sesión y expiración inactiva se aplica sin esperar',
          async () => {
            const auth = await login();
            const hash = createHash('sha256').update(auth.cookie.split('=')[1]).digest('hex');
            const before = (
              await db.query('SELECT "lastUserActivityAt" FROM "Session" WHERE "tokenHash"=$1', [
                hash,
              ])
            ).rows[0].lastUserActivityAt.getTime();
            now += 20 * 60_000;
            assert.equal((await request('/me', { cookie: auth.cookie })).status, 200);
            assert.equal(
              (
                await db.query('SELECT "lastUserActivityAt" FROM "Session" WHERE "tokenHash"=$1', [
                  hash,
                ])
              ).rows[0].lastUserActivityAt.getTime(),
              before,
            );
            now += 10 * 60_000 + 1;
            assert.equal((await request('/me', { cookie: auth.cookie })).status, 401);
          },
        );
        await t.test(
          'actividad real renueva como máximo por minuto y nunca supera ocho horas',
          async () => {
            const auth = await login();
            now += 61_000;
            assert.equal(
              (
                await request('/session/activity', {
                  body: {},
                  cookie: auth.cookie,
                  csrf: auth.csrf,
                })
              ).status,
              204,
            );
            const first = authResponseSchema.parse(
              await (await request('/me', { cookie: auth.cookie })).json(),
            );
            assert.ok(first.meta.session.idleExpiresAt > auth.data.meta.session.idleExpiresAt);
            now += 5000;
            await request('/session/activity', { body: {}, cookie: auth.cookie, csrf: auth.csrf });
            const second = authResponseSchema.parse(
              await (await request('/me', { cookie: auth.cookie })).json(),
            );
            assert.equal(second.meta.session.idleExpiresAt, first.meta.session.idleExpiresAt);
            now += AUTH_POLICY.absoluteMs;
            const hash = createHash('sha256').update(auth.cookie.split('=')[1]).digest('hex');
            await db.query('UPDATE "Session" SET "lastUserActivityAt"=$1 WHERE "tokenHash"=$2', [
              new Date(now - 1000),
              hash,
            ]);
            assert.equal((await request('/me', { cookie: auth.cookie })).status, 401);
          },
        );
        await t.test(
          'cinco fallos bloquean de forma persistida y el acceso vuelve tras la ventana',
          async () => {
            const locked = { ...client, email: 'locked@example.com' };
            assert.equal((await request('/register', { body: locked })).status, 201);
            for (let i = 0; i < 5; i++) {
              const response = await request('/login', {
                body: { email: locked.email, password: 'wrong' },
              });
              assert.equal(response.status, i < 4 ? 401 : 429);
              if (i === 4) assert.ok(Number(response.headers.get('retry-after')) > 0);
            }
            assert.equal(
              (await request('/login', { body: { email: locked.email, password } })).status,
              429,
            );
            const row = (
              await db.query(
                'SELECT "failedLoginCount","lockedUntil" FROM "User" WHERE "emailCanonical"=$1',
                [locked.email],
              )
            ).rows[0];
            assert.equal(row.failedLoginCount, 5);
            assert.ok(row.lockedUntil > new Date(now));
            now += AUTH_POLICY.blockMs + 1;
            await login(locked);
            assert.equal(
              (
                await db.query('SELECT "failedLoginCount" FROM "User" WHERE "emailCanonical"=$1', [
                  locked.email,
                ])
              ).rows[0].failedLoginCount,
              0,
            );
          },
        );
        const admin = { name: 'Admin de pruebas', email: 'admin@example.com', password };
        await t.test(
          'CLI interna crea admin con hash y no promociona ni modifica cuentas existentes',
          async () => {
            const cli = resolve(projectRoot, 'apps/api/dist/auth/create-admin.js');
            const env = { DATABASE_URL: url };
            const result = await runNode([cli], {
              env,
              input: JSON.stringify(admin),
              cwd: resolve(projectRoot, 'apps/api'),
            });
            assert.equal(result.code, 0, result.stderr);
            assert.equal(result.stdout.includes(password), false);
            assert.equal(JSON.parse(result.stdout).role, 'admin');
            const failed = await runNode([cli], {
              env,
              input: JSON.stringify({ ...admin, email: client.email }),
              cwd: resolve(projectRoot, 'apps/api'),
            });
            assert.equal(failed.code, 1);
            assert.equal(failed.stderr.includes(password), false);
            assert.equal(
              (await db.query('SELECT role FROM "User" WHERE "emailCanonical"=$1', [client.email]))
                .rows[0].role,
              'client',
            );
          },
        );
        await t.test(
          'roles y estado se revalidan incluso con cookie anterior a suspensión/desactivación',
          async () => {
            const c = await login();
            const p = await login(producer);
            const a = await login(admin);
            assert.equal((await request('/probe/admin', { cookie: c.cookie })).status, 403);
            assert.equal((await request('/probe/admin', { cookie: p.cookie })).status, 403);
            assert.equal((await request('/probe/admin', { cookie: a.cookie })).status, 200);
            assert.equal((await request('/probe/producer', { cookie: p.cookie })).status, 200);
            await db.query(
              `UPDATE "ProducerProfile" SET "approvalStatus"='suspended' WHERE "userId"=(SELECT id FROM "User" WHERE "emailCanonical"=$1)`,
              [producer.email],
            );
            assert.equal((await request('/probe/producer', { cookie: p.cookie })).status, 403);
            assert.equal(
              (await (await request('/me', { cookie: p.cookie })).json()).data.producerStatus,
              'suspended',
            );
            await db.query('UPDATE "User" SET active=false WHERE "emailCanonical"=$1', [
              producer.email,
            ]);
            assert.equal((await request('/me', { cookie: p.cookie })).status, 401);
            await db.query('UPDATE "User" SET active=true WHERE "emailCanonical"=$1', [
              producer.email,
            ]);
            assert.equal((await request('/me', { cookie: p.cookie })).status, 401);
            await db.query(
              'UPDATE "User" SET "credentialVersion"="credentialVersion"+1 WHERE "emailCanonical"=$1',
              [client.email],
            );
            assert.equal((await request('/me', { cookie: c.cookie })).status, 401);
          },
        );
        await t.test(
          'límite por origen de red no confía en X-Forwarded-For; rutas comerciales futuras siguen ausentes',
          async () => {
            now += 16 * 60_000;
            for (let i = 0; i < 21; i++)
              assert.equal(
                (
                  await request('/register', {
                    body: {},
                    headers: { 'X-Forwarded-For': `10.0.0.${i + 1}` },
                  })
                ).status,
                i < 20 ? 400 : 429,
              );
            assert.equal(
              (await request('/commercial-not-implemented', { body: { email: client.email } }))
                .status,
              404,
            );
          },
        );
        await t.test(
          'producción exige HTTPS y secreto configurado; ninguna contraseña se pasa por argumentos',
          () => {
            const nodeEnv = process.env.NODE_ENV;
            const web = process.env.WEB_ORIGIN;
            const secret = process.env.AUTH_CSRF_SECRET;
            try {
              process.env.NODE_ENV = 'production';
              assert.throws(authSettings);
              process.env.WEB_ORIGIN = 'https://example.com';
              delete process.env.AUTH_CSRF_SECRET;
              assert.throws(authSettings);
              process.env.AUTH_CSRF_SECRET = randomBytes(32).toString('hex');
              assert.equal(authSettings().secureCookies, true);
            } finally {
              if (nodeEnv === undefined) delete process.env.NODE_ENV;
              else process.env.NODE_ENV = nodeEnv;
              process.env.WEB_ORIGIN = web;
              process.env.AUTH_CSRF_SECRET = secret;
            }
          },
        );
      } finally {
        await app.close();
        for (const [key, value] of Object.entries(previous)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
      }
    });
  },
);
