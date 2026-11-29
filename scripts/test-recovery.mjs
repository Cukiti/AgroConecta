import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, createHash } from 'node:crypto';
import { withIsolatedPostgres } from './testing/postgres.mjs';
import { startInbox } from './testing/smtp-inbox.mjs';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { AuthClock } = require('../apps/api/dist/auth/auth.settings.js');
const { PasswordResetService } = require('../apps/api/dist/auth/password-reset.service.js');
const { ResetMailer } = require('../apps/api/dist/auth/reset-mailer.js');
const argon2 = require('argon2');
const hash = (token) => createHash('sha256').update(token).digest('hex');

test('B2: recuperación HTTP/SMTP con PostgreSQL real aislado', { timeout: 180000 }, async (t) => {
  await withIsolatedPostgres(async ({ url, connect }) => {
    const inbox = await startInbox();
    const keys = [
      'DATABASE_URL',
      'WEB_ORIGIN',
      'AUTH_CSRF_SECRET',
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASSWORD',
      'SMTP_FROM',
      'NODE_ENV',
    ];
    const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
    const origin = 'http://127.0.0.1:3000';
    Object.assign(process.env, {
      DATABASE_URL: url,
      WEB_ORIGIN: origin,
      AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(inbox.port),
      SMTP_FROM: 'recuperacion@example.test',
      NODE_ENV: 'test',
    });
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
    const app = await NestFactory.create(AppModule, { logger: false, bodyParser: false });
    configureHttp(app);
    let now = Date.now();
    app.get(AuthClock).now = () => new Date(now);
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const db = await connect();
    const resets = app.get(PasswordResetService);
    const original = ' Frase inicial de prueba 2026! ';
    const replacement = ' Nueva frase con espacios 2026! ';
    const email = 'recuperacion@example.test';
    const request = (path, body, headers = {}) =>
      fetch(`${base}/api/v1/auth${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json' }),
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const ask = (address = email) => request('/password-reset/request', { email: address });
    const check = (token) => request('/password-reset/check', { token });
    const confirm = (token, password = replacement) =>
      request('/password-reset/confirm', { token, password });
    const latestToken = () => {
      const link = inbox.messages
        .at(-1)
        .text.match(/https?:\/\/\S+\/restablecer-contrasena#token=[a-f0-9]{64}/)?.[0];
      assert.ok(link, 'SMTP inbox must contain a usable recovery link');
      assert.equal(new URL(link).origin, origin);
      assert.equal(new URL(link).search, '');
      return new URLSearchParams(new URL(link).hash.slice(1)).get('token');
    };
    const newLink = async () => {
      assert.equal((await ask()).status, 202);
      await resets.whenIdle();
      return latestToken();
    };
    const user = async () =>
      (await db.query('SELECT * FROM "User" WHERE "emailCanonical"=$1', [email])).rows[0];
    const advance = () => {
      now += 16 * 60_000;
    };
    let token;
    let closed = false;
    try {
      assert.equal(
        (
          await request('/register', {
            name: 'Cuenta de recuperación',
            email,
            password: original,
            role: 'client',
          })
        ).status,
        201,
      );
      await t.test(
        'respuesta equivalente sin cookie/token y recepción SMTP real de enlace de origen configurado',
        async () => {
          const count = inbox.messages.length;
          const known = await ask(' RECUPERACION@EXAMPLE.TEST ');
          const unknown = await ask('desconocido@example.test');
          assert.equal(known.status, 202);
          assert.equal(unknown.status, 202);
          assert.equal(known.headers.get('cache-control'), 'no-store');
          assert.equal(known.headers.has('set-cookie'), false);
          assert.deepEqual(await known.json(), await unknown.json());
          await resets.whenIdle();
          assert.equal(inbox.messages.length, count + 1);
          assert.equal(inbox.messages.at(-1).to, email);
          token = latestToken();
          assert.deepEqual((await (await check(token)).json()).data, { valid: true });
          const row = (
            await db.query('SELECT * FROM "PasswordReset" WHERE "tokenHash"=$1', [hash(token)])
          ).rows[0];
          assert.ok(row);
          assert.equal(row.expiresAt - row.createdAt, 15 * 60_000);
          assert.equal(JSON.stringify(row).includes(token), false);
          assert.equal(row.usedAt, null);
        },
      );
      await t.test(
        'otra solicitud revoca enlaces anteriores y permite seguir entrando con contraseña actual',
        async () => {
          const old = token;
          token = await newLink();
          assert.notEqual(token, old);
          const invalid = await confirm(old);
          assert.equal(invalid.status, 400);
          assert.equal((await invalid.json()).error.code, 'INVALID_RESET_TOKEN');
          assert.equal((await request('/login', { email, password: original })).status, 200);
        },
      );
      advance();
      await t.test(
        'enlace vence exactamente a los quince minutos; inválido y vencido usan el mismo error',
        async () => {
          token = await newLink();
          now += 15 * 60_000;
          assert.deepEqual((await (await check(token)).json()).data, { valid: false });
          const expired = await confirm(token);
          const invalid = await confirm(randomBytes(32).toString('hex'));
          assert.equal(expired.status, 400);
          const a = (await expired.json()).error;
          const b = (await invalid.json()).error;
          assert.equal(a.code, b.code);
          assert.equal(a.message, b.message);
          assert.ok(await argon2.verify((await user()).passwordHash, original));
        },
      );
      advance();
      await t.test(
        'política de contraseña, JSON/origen/DTO estrictos sin consumir el enlace',
        async () => {
          token = await newLink();
          assert.equal((await confirm(token, 'corta')).status, 400);
          assert.equal(
            (
              await request('/password-reset/confirm', {
                token,
                password: replacement,
                userId: (await user()).id,
              })
            ).status,
            400,
          );
          assert.equal((await ask('inválido')).status, 400);
          assert.equal(
            (
              await request(
                '/password-reset/request',
                { email },
                { Origin: 'https://otro.example' },
              )
            ).status,
            403,
          );
          assert.equal(
            (await request('/password-reset/request', { email }, { 'Content-Type': 'text/plain' }))
              .status,
            415,
          );
          const row = (
            await db.query('SELECT "usedAt" FROM "PasswordReset" WHERE "tokenHash"=$1', [
              hash(token),
            ])
          ).rows[0];
          assert.equal(row.usedAt, null);
        },
      );
      advance();
      await t.test(
        'dos confirmaciones concurrentes: un éxito, hash Argon2id y todas las sesiones revocadas',
        async () => {
          const cookies = [];
          for (let i = 0; i < 2; i++) {
            const login = await request('/login', { email, password: original });
            assert.equal(login.status, 200);
            cookies.push(login.headers.getSetCookie()[0].split(';')[0]);
          }
          token = await newLink();
          const before = await user();
          const results = await Promise.all([confirm(token), confirm(token)]);
          assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
          for (const result of results) assert.equal(result.headers.has('set-cookie'), false);
          const after = await user();
          assert.equal(after.credentialVersion, before.credentialVersion + 1);
          assert.ok(after.passwordHash.startsWith('$argon2id$'));
          assert.ok(await argon2.verify(after.passwordHash, replacement));
          assert.equal(await argon2.verify(after.passwordHash, replacement.trim()), false);
          assert.equal((await confirm(token)).status, 400);
          for (const Cookie of cookies)
            assert.equal((await request('/me', undefined, { Cookie })).status, 401);
          assert.equal(
            (
              await db.query(
                'SELECT count(*)::int AS n FROM "Session" WHERE "userId"=$1 AND "revokedAt" IS NULL',
                [after.id],
              )
            ).rows[0].n,
            0,
          );
          assert.equal(
            (
              await db.query(
                'SELECT count(*)::int AS n FROM "PasswordReset" WHERE "userId"=$1 AND "revokedAt" IS NULL AND "usedAt" IS NULL',
                [after.id],
              )
            ).rows[0].n,
            0,
          );
          assert.equal((await request('/login', { email, password: original })).status, 401);
          assert.equal((await request('/login', { email, password: replacement })).status, 200);
        },
      );
      advance();
      await t.test('fallo transaccional revierte consumo, credenciales y sesiones', async () => {
        token = await newLink();
        const before = await user();
        const sessions = (
          await db.query('SELECT * FROM "Session" WHERE "userId"=$1 ORDER BY id', [before.id])
        ).rows;
        await db.query(
          `CREATE FUNCTION recovery_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture rollback'; END $$; CREATE TRIGGER recovery_fail BEFORE UPDATE ON "User" FOR EACH ROW EXECUTE FUNCTION recovery_fail()`,
        );
        try {
          assert.equal((await confirm(token)).status, 500);
        } finally {
          await db.query('DROP TRIGGER recovery_fail ON "User"; DROP FUNCTION recovery_fail()');
        }
        assert.deepEqual(await user(), before);
        assert.deepEqual(
          (await db.query('SELECT * FROM "Session" WHERE "userId"=$1 ORDER BY id', [before.id]))
            .rows,
          sessions,
        );
        const row = (
          await db.query('SELECT * FROM "PasswordReset" WHERE "tokenHash"=$1', [hash(token)])
        ).rows[0];
        assert.equal(row.usedAt, null);
        assert.equal(row.revokedAt, null);
        assert.equal((await confirm(token)).status, 200);
      });
      advance();
      await t.test(
        'SMTP rechaza: no recepción falsa, token fallido revocado, reintento posible',
        async () => {
          const count = inbox.messages.length;
          inbox.rejectDelivery(true);
          assert.equal((await ask()).status, 202);
          await resets.whenIdle();
          assert.equal(inbox.messages.length, count);
          const rows = (
            await db.query(
              'SELECT * FROM "PasswordReset" WHERE "userId"=$1 ORDER BY "createdAt" DESC',
              [(await user()).id],
            )
          ).rows;
          assert.ok(rows[0].revokedAt);
          inbox.rejectDelivery(false);
          token = await newLink();
          assert.equal(inbox.messages.length, count + 1);
        },
      );
      advance();
      await t.test(
        'cuenta desactivada: misma respuesta, sin correo ni cambio con enlace previo',
        async () => {
          token = await newLink();
          await db.query('UPDATE "User" SET active=false WHERE "emailCanonical"=$1', [email]);
          const count = inbox.messages.length;
          assert.equal((await ask()).status, 202);
          await resets.whenIdle();
          assert.equal(inbox.messages.length, count);
          assert.equal((await confirm(token)).status, 400);
          await db.query('UPDATE "User" SET active=true WHERE "emailCanonical"=$1', [email]);
        },
      );
      advance();
      await t.test(
        'límites equivalentes por correo; límite de fuente no confía en X-Forwarded-For',
        async () => {
          for (let i = 0; i < 5; i++) assert.equal((await ask('ausente@example.test')).status, 202);
          const limited = await ask('ausente@example.test');
          assert.equal(limited.status, 429);
          assert.ok(Number(limited.headers.get('retry-after')) > 0);
          advance();
          for (let i = 0; i < 20; i++)
            assert.equal(
              (
                await request(
                  '/password-reset/request',
                  { email: `sin-${i}@example.test` },
                  { 'X-Forwarded-For': `192.0.2.${i}` },
                )
              ).status,
              202,
            );
          assert.equal((await ask('otro@example.test')).status, 429);
          await resets.whenIdle();
        },
      );
      await t.test('sin SMTP configurado falla explícitamente sin fingir envío', () => {
        delete process.env.SMTP_HOST;
        const mailer = new ResetMailer();
        assert.throws(
          () => mailer.assertConfigured(),
          (error) => error.getStatus() === 503,
        );
      });
      advance();
      await t.test(
        '202 no espera SMTP; cierre ordenado drena la cola antes de desconectar la base',
        async () => {
          const mailer = app.get(ResetMailer);
          const send = mailer.send.bind(mailer);
          let release;
          let entered;
          const gate = new Promise((done) => {
            release = done;
          });
          const started = new Promise((done) => {
            entered = done;
          });
          mailer.send = async (...args) => {
            entered();
            await gate;
            return send(...args);
          };
          const count = inbox.messages.length;
          let closing;
          try {
            // A blocking SMTP adapter must not prevent the generic HTTP response.
            const accepted = await fetch(`${base}/api/v1/auth/password-reset/request`, {
              method: 'POST',
              signal: AbortSignal.timeout(3000),
              headers: { Origin: origin, 'Content-Type': 'application/json' },
              body: JSON.stringify({ email }),
            });
            assert.equal(accepted.status, 202);
            await started;
            assert.equal(inbox.messages.length, count);
            closing = app.close().then(() => {
              closed = true;
            });
            await new Promise((done) => setImmediate(done));
            assert.equal(closed, false);
            assert.throws(
              () => resets.request(email),
              (error) => error.getStatus() === 503,
            );
          } finally {
            release();
            if (closing) await closing;
            mailer.send = send;
          }
          assert.equal(inbox.messages.length, count + 1);
          const row = (
            await db.query('SELECT * FROM "PasswordReset" WHERE "tokenHash"=$1', [
              hash(latestToken()),
            ])
          ).rows[0];
          assert.ok(row);
        },
      );
    } finally {
      await resets.whenIdle();
      if (!closed) await app.close();
      await inbox.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});
