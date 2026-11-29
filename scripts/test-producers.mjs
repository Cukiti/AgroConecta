import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { readdir } from 'node:fs/promises';
import { withIsolatedPostgres } from './testing/postgres.mjs';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { provisionAdmin } = require('../apps/api/dist/auth/provision-admin.js');
const { PrismaService } = require('../apps/api/dist/prisma.service.js');
const { ProducersService } = require('../apps/api/dist/producers/producers.service.js');
const { AuthService } = require('../apps/api/dist/auth/auth.service.js');
const { ProfileMediaService } = require('../apps/api/dist/producers/profile-media.service.js');
const { producerPrivateSchema, adminUserSchema } = require('@agroconecta/contracts');
const sharp = require('sharp');

test(
  'B3: perfiles, fotos privadas y moderación con HTTP/PostgreSQL/archivos reales aislados',
  { timeout: 180000 },
  async (t) => {
    await withIsolatedPostgres(async ({ url, connect, sandbox }) => {
      const previous = Object.fromEntries(
        ['DATABASE_URL', 'WEB_ORIGIN', 'AUTH_CSRF_SECRET', 'MEDIA_DIRECTORY'].map((key) => [
          key,
          process.env[key],
        ]),
      );
      const origin = 'http://127.0.0.1:3000';
      const mediaRoot = join(sandbox, 'media');
      Object.assign(process.env, {
        DATABASE_URL: url,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
        MEDIA_DIRECTORY: mediaRoot,
      });
      const app = await NestFactory.create(AppModule, { logger: false, bodyParser: false });
      configureHttp(app);
      await app.listen(0, '127.0.0.1');
      const base = await app.getUrl();
      const db = await connect();
      const password = `Frase de prueba ${randomBytes(16).toString('hex')}`;
      const request = (path, { body, method, cookie, csrf, headers = {} } = {}) =>
        fetch(base + '/api/v1' + path, {
          method: method ?? (body === undefined ? 'GET' : 'POST'),
          headers: {
            ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json' }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
            ...headers,
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const register = (email, role = 'producer') =>
        request('/auth/register', {
          body: {
            email,
            password,
            name: email,
            role,
            ...(role === 'producer'
              ? { producer: { businessName: email, location: 'Zona de prueba' } }
              : {}),
          },
        });
      async function login(email) {
        const response = await request('/auth/login', { body: { email, password } });
        assert.equal(response.status, 200);
        const value = await response.json();
        return {
          cookie: response.headers.getSetCookie()[0].split(';')[0],
          csrf: value.meta.csrfToken,
        };
      }
      const own = async (who) => {
        const response = await request('/producer/profile', who);
        assert.equal(response.status, 200);
        return producerPrivateSchema.parse((await response.json()).data);
      };
      const update = (who, body) => request('/producer/profile', { ...who, method: 'PATCH', body });
      const moderate = (id, body) =>
        request(`/admin/producers/${id}/status`, { ...admin, method: 'PATCH', body });
      async function upload(who, bytes, fields = { purpose: 'profile' }, headers = {}) {
        const form = new FormData();
        for (const [key, value] of Object.entries(fields)) form.append(key, value);
        form.append('file', new Blob([bytes], { type: 'image/png' }), 'foto.png');
        return fetch(base + '/api/v1/producer/media', {
          method: 'POST',
          headers: { Origin: origin, Cookie: who.cookie, 'X-CSRF-Token': who.csrf, ...headers },
          body: form,
        });
      }
      let a, b, client, admin, profile, photo;
      try {
        for (const email of ['a@example.test', 'b@example.test', 'r@example.test'])
          assert.equal((await register(email)).status, 201);
        assert.equal((await register('c@example.test', 'client')).status, 201);
        await provisionAdmin(app.get(PrismaService), {
          name: 'Admin de prueba',
          email: 'admin@example.test',
          password,
        });
        a = await login('a@example.test');
        b = await login('b@example.test');
        client = await login('c@example.test');
        admin = await login('admin@example.test');
        profile = await own(a);
        await t.test(
          'perfil propio privado, sin credenciales y con denegación por sesión/rol',
          async () => {
            assert.equal(profile.approvalStatus, 'pending');
            assert.equal(profile.photo, null);
            for (const path of ['/producer/profile', '/admin/users', '/admin/producers'])
              assert.equal((await request(path)).status, 401);
            assert.equal((await request('/producer/profile', client)).status, 403);
            assert.equal((await request('/admin/users', a)).status, 403);
            assert.equal((await request('/admin/producers', client)).status, 403);
            for (const key of ['passwordHash', 'userId', 'emailCanonical', 'credentialVersion'])
              assert.equal(key in profile, false);
          },
        );
        await t.test(
          'campos editables, contacto público explícito, persistencia y aprobación intacta',
          async () => {
            const response = await update(a, {
              version: profile.version,
              businessName: ' Finca A ',
              description: 'Descripción pública',
              location: ' Santo Domingo ',
              publicContact: 'Teléfono público 809 000 0000',
            });
            assert.equal(response.status, 200);
            profile = (await response.json()).data;
            assert.equal(profile.businessName, 'Finca A');
            assert.equal(profile.approvalStatus, 'pending');
            assert.equal(profile.version, 2);
            assert.deepEqual(await own(a), profile);
          },
        );
        await t.test('propiedad, DTO/origen/CSRF/versiones inválidas conservan datos', async () => {
          const before = await own(b);
          for (const extra of [
            { userId: before.id },
            { approvalStatus: 'approved' },
            { role: 'admin' },
            { businessName: '' },
            { location: null },
          ])
            assert.equal((await update(a, { version: profile.version, ...extra })).status, 400);
          assert.equal(
            (await update({ ...a, csrf: 'bad' }, { version: profile.version, location: 'Cambio' }))
              .status,
            403,
          );
          assert.equal(
            (
              await request('/producer/profile', {
                ...a,
                method: 'PATCH',
                body: { version: profile.version, location: 'Cambio' },
                headers: { Origin: 'https://otro.test' },
              })
            ).status,
            403,
          );
          assert.equal((await update(a, { version: 1, location: 'Vieja' })).status, 409);
          assert.deepEqual(await own(b), before);
          assert.deepEqual(await own(a), profile);
        });
        await t.test('dos ediciones simultáneas: una guarda y otra detecta conflicto', async () => {
          const responses = await Promise.all([
            update(a, { version: profile.version, location: 'Zona A' }),
            update(a, { version: profile.version, location: 'Zona B' }),
          ]);
          assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
          profile = await own(a);
          assert.equal(profile.version, 3);
        });
        await t.test(
          'foto raster real reprocesada, sin EXIF, privada antes de aprobación y asociación propia',
          async () => {
            const bytes = await sharp({
              create: { width: 36, height: 24, channels: 3, background: '#257743' },
            })
              .jpeg()
              .withExif({ IFD0: { Artist: 'metadata privada' } })
              .toBuffer();
            const response = await upload(a, bytes);
            assert.equal(response.status, 201);
            photo = (await response.json()).data.id;
            assert.equal((await request(`/media/${photo}`)).status, 404);
            assert.equal((await request(`/media/${photo}`, b)).status, 404);
            assert.equal((await request(`/media/${photo}`, admin)).status, 200);
            const image = await request(`/media/${photo}`, a);
            assert.equal(image.headers.get('cache-control'), 'no-store');
            assert.equal(image.headers.get('content-type'), 'image/webp');
            const metadata = await sharp(Buffer.from(await image.arrayBuffer())).metadata();
            assert.equal(metadata.format, 'webp');
            assert.equal(metadata.exif, undefined);
            assert.equal((await update(b, { version: 1, photoAssetId: photo })).status, 404);
            assert.equal(
              (await update(a, { version: profile.version, photoAssetId: photo })).status,
              200,
            );
            profile = await own(a);
            assert.equal(profile.photo.id, photo);
            assert.equal((await request(`/media/${photo}`)).status, 404);
          },
        );
        await t.test(
          'archivo falso/SVG/excesivo/campos extra y purpose futuro fallan sin sustituir foto',
          async () => {
            const before = (await db.query('SELECT count(*)::int AS n FROM "MediaAsset"')).rows[0]
              .n;
            for (const bytes of [
              Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
              Buffer.from('fake.png'),
              Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
            ])
              assert.equal((await upload(a, bytes)).status, 415);
            const huge = await sharp({
              create: { width: 5000, height: 4001, channels: 3, background: 'red' },
            })
              .png()
              .toBuffer();
            assert.equal((await upload(a, huge)).status, 415);
            assert.equal((await upload(a, Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
            const png = await sharp({
              create: { width: 2, height: 2, channels: 3, background: 'red' },
            })
              .png()
              .toBuffer();
            assert.equal((await upload(a, png, { purpose: 'unknown' })).status, 400);
            assert.equal(
              (await upload(a, png, { purpose: 'profile', owner: 'other' })).status,
              400,
            );
            assert.equal(
              (await upload(a, png, { purpose: 'profile' }, { 'X-CSRF-Token': 'bad' })).status,
              403,
            );
            assert.equal((await own(a)).photo.id, photo);
            assert.equal(
              (await db.query('SELECT count(*)::int AS n FROM "MediaAsset"')).rows[0].n,
              before,
            );
          },
        );
        await t.test(
          'usuarios/productores paginados, filtro válido y datos administrativos mínimos',
          async () => {
            const response = await request('/admin/users?page=1&pageSize=2', admin);
            assert.equal(response.status, 200);
            const users = await response.json();
            assert.equal(users.data.length, 2);
            assert.equal(users.meta.total, 5);
            users.data.forEach((user) => adminUserSchema.parse(user));
            assert.equal(JSON.stringify(users).includes('passwordHash'), false);
            const empty = await request('/admin/users?page=99&pageSize=2', admin);
            assert.deepEqual((await empty.json()).data, []);
            for (const path of [
              '/admin/users?page=2147483647&pageSize=100',
              '/admin/producers?page=2147483647&pageSize=100',
            ]) {
              const far = await request(path, admin);
              assert.equal(far.status, 200);
              assert.deepEqual((await far.json()).data, []);
            }
            const list = await request('/admin/producers?status=pending', admin);
            const pending = await list.json();
            assert.equal(pending.meta.total, 3);
            assert.equal(pending.data.find((row) => row.id === profile.id).representative, 'a@example.test');
            const filtered = await request('/admin/users?q=A%40EXAMPLE.TEST&role=producer&active=true&pageSize=1', admin);
            const filteredBody = await filtered.json();
            assert.equal(filtered.status, 200);
            assert.equal(filteredBody.meta.total, 1);
            assert.equal(filteredBody.data[0].email, 'a@example.test');
            const inactive = await request('/admin/users?role=producer&active=false', admin);
            assert.deepEqual((await inactive.json()).data, []);
            const overview = await request('/admin/overview', admin);
            assert.equal(overview.status, 200);
            assert.deepEqual((await overview.json()).data.producers, { pending: 3, approved: 0, rejected: 0, suspended: 0 });
            assert.equal((await request('/admin/overview', client)).status, 403);
            assert.equal((await request('/admin/producers?status=invalid', admin)).status, 400);
            assert.equal((await request('/admin/users?page=0', admin)).status, 400);
            assert.equal((await request('/admin/producers/not-uuid', admin)).status, 400);
            assert.equal((await request(`/admin/producers/${randomUUID()}`, admin)).status, 404);
          },
        );
        await t.test(
          'aprobar concurrente con rechazo: un estado y un evento; foto pública solo al aprobar',
          async () => {
            const results = await Promise.all([
              moderate(profile.id, { version: profile.version, status: 'approved' }),
              moderate(profile.id, {
                version: profile.version,
                status: 'rejected',
                reason: 'Revisión alternativa',
              }),
            ]);
            assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
            profile = await own(a);
            const events = (
              await db.query('SELECT * FROM "ModerationEvent" WHERE "producerId"=$1', [profile.id])
            ).rows;
            assert.equal(events.length, 1);
            assert.equal(events[0].beforeState, 'pending');
            assert.equal(events[0].afterState, profile.approvalStatus);
            assert.equal(
              events[0].adminUserId,
              (
                await db.query('SELECT id FROM "User" WHERE "emailCanonical"=$1', [
                  'admin@example.test',
                ])
              ).rows[0].id,
            );
            // Winner is not assumed. A separate pending profile below deterministically verifies suspension.
            assert.equal(
              (await request(`/media/${photo}`)).status,
              profile.approvalStatus === 'approved' ? 200 : 404,
            );
            assert.equal(
              (
                await moderate(profile.id, {
                  version: profile.version,
                  status: profile.approvalStatus,
                  ...(profile.approvalStatus === 'rejected' ? { reason: 'Repetición' } : {}),
                })
              ).status,
              409,
            );
          },
        );
        await t.test(
          'rechazo y suspensión exigen motivo; permisos de sesión existente y visibilidad se revalidan',
          async () => {
            const p = await own(b);
            const raster = await sharp({
              create: { width: 8, height: 6, channels: 3, background: 'green' },
            })
              .png()
              .toBuffer();
            const uploaded = await upload(b, raster);
            assert.equal(uploaded.status, 201);
            const bPhoto = (await uploaded.json()).data.id;
            assert.equal(
              (await update(b, { version: p.version, photoAssetId: bPhoto })).status,
              200,
            );
            p.version = (await own(b)).version;
            assert.equal(
              (await moderate(p.id, { version: p.version, status: 'rejected' })).status,
              400,
            );
            assert.equal(
              (await moderate(p.id, { version: p.version, status: 'approved' })).status,
              200,
            );
            assert.equal((await request(`/media/${bPhoto}`)).status, 200);
            const replacementUpload = await upload(b, raster);
            assert.equal(replacementUpload.status, 201);
            const replacementId = (await replacementUpload.json()).data.id;
            assert.equal(
              (await update(b, { version: (await own(b)).version, photoAssetId: replacementId }))
                .status,
              200,
            );
            assert.equal((await request(`/media/${bPhoto}`)).status, 404);
            assert.equal((await request(`/media/${replacementId}`)).status, 200);
            assert.equal(
              (await update(b, { version: (await own(b)).version, photoAssetId: null })).status,
              200,
            );
            assert.equal((await request(`/media/${replacementId}`)).status, 404);
            assert.equal(
              (await update(b, { version: (await own(b)).version, photoAssetId: bPhoto })).status,
              200,
            );
            const approvedProfile = await own(b);
            assert.equal(
              (
                await update(b, {
                  version: approvedProfile.version,
                  description: 'Edición tras aprobación',
                })
              ).status,
              200,
            );
            assert.equal((await own(b)).approvalStatus, 'approved');
            let current = await own(b);
            assert.equal(
              (await moderate(p.id, { version: current.version, status: 'suspended' })).status,
              400,
            );
            assert.equal(
              (
                await moderate(p.id, {
                  version: current.version,
                  status: 'suspended',
                  reason: 'Motivo de prueba',
                })
              ).status,
              200,
            );
            current = await own(b);
            assert.equal(current.approvalStatus, 'suspended');
            assert.equal((await request(`/media/${bPhoto}`)).status, 404);
            assert.equal((await request(`/media/${bPhoto}`, b)).status, 200);
            assert.equal(
              (await update(b, { version: current.version, location: 'No permitido' })).status,
              403,
            );
            const png = await sharp({
              create: { width: 2, height: 2, channels: 3, background: 'red' },
            })
              .png()
              .toBuffer();
            assert.equal((await upload(b, png)).status, 403);
            assert.equal(
              (await moderate(p.id, { version: current.version, status: 'approved' })).status,
              409,
            );
            const r = await login('r@example.test');
            const rp = await own(r);
            assert.equal(
              (
                await moderate(rp.id, {
                  version: rp.version,
                  status: 'rejected',
                  reason: 'Datos insuficientes',
                })
              ).status,
              200,
            );
            assert.equal(
              (await update(r, { version: rp.version + 1, location: 'No' })).status,
              403,
            );
          },
        );
        await t.test(
          'fallo del evento revierte estado/versión; no auditoría ficticia',
          async () => {
            // Isolated SQL fixture returns one rejected profile to pending solely for rollback testing.
            const current = await own(b);
            await db.query(
              'UPDATE "ProducerProfile" SET "approvalStatus"=\'pending\' WHERE id=$1',
              [current.id],
            );
            const before = await own(b);
            const count = (await db.query('SELECT count(*)::int AS n FROM "ModerationEvent"'))
              .rows[0].n;
            await db.query(
              `CREATE FUNCTION moderation_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture rollback'; END $$; CREATE TRIGGER moderation_fail BEFORE INSERT ON "ModerationEvent" FOR EACH ROW EXECUTE FUNCTION moderation_fail()`,
            );
            try {
              assert.equal(
                (await moderate(before.id, { version: before.version, status: 'approved' })).status,
                500,
              );
            } finally {
              await db.query(
                'DROP TRIGGER moderation_fail ON "ModerationEvent"; DROP FUNCTION moderation_fail()',
              );
            }
            assert.deepEqual(await own(b), before);
            assert.equal(
              (await db.query('SELECT count(*)::int AS n FROM "ModerationEvent"')).rows[0].n,
              count,
            );
          },
        );
        await t.test(
          'revalidación transaccional rechaza contexto previo a suspensión/desactivación',
          async () => {
            const auth = app.get(AuthService);
            const context = await auth.authenticate(b.cookie.split('=')[1]);
            const p = await own(b);
            await moderate(p.id, { version: p.version, status: 'approved' });
            const approved = await own(b);
            await moderate(p.id, {
              version: approved.version,
              status: 'suspended',
              reason: 'Restricción',
            });
            await assert.rejects(
              app
                .get(ProducersService)
                .update(context, { version: approved.version + 1, location: 'No permitido' }),
              (error) => error.getStatus() === 403,
            );
            await db.query('UPDATE "User" SET active=false WHERE "emailCanonical"=$1', [
              'b@example.test',
            ]);
            await assert.rejects(
              app
                .get(ProducersService)
                .update(context, { version: approved.version + 1, location: 'No permitido' }),
              (error) => error.getStatus() === 401,
            );
            assert.equal((await request('/producer/profile', b)).status, 401);
          },
        );
        await t.test('fallo SQL al crear media retira solo sus archivos nuevos', async () => {
          const r = await login('r@example.test');
          await db.query(
            'UPDATE "ProducerProfile" SET "approvalStatus"=\'pending\' WHERE "userId"=(SELECT id FROM "User" WHERE "emailCanonical"=\'r@example.test\')',
          );
          const before = (await readdir(mediaRoot)).sort();
          await db.query(
            `CREATE FUNCTION media_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture rollback'; END $$; CREATE TRIGGER media_fail BEFORE INSERT ON "MediaAsset" FOR EACH ROW EXECUTE FUNCTION media_fail()`,
          );
          try {
            const png = await sharp({
              create: { width: 2, height: 2, channels: 3, background: 'red' },
            })
              .png()
              .toBuffer();
            assert.equal((await upload(r, png)).status, 500);
          } finally {
            await db.query('DROP TRIGGER media_fail ON "MediaAsset"; DROP FUNCTION media_fail()');
          }
          assert.deepEqual((await readdir(mediaRoot)).sort(), before);
        });
        await t.test(
          'privilegios administrativos revocados no sobreviven en un contexto anterior',
          async () => {
            const context = await app.get(AuthService).authenticate(admin.cookie.split('=')[1]);
            await db.query('UPDATE "User" SET role=\'client\' WHERE id=$1', [context.user.id]);
            try {
              assert.equal((await request('/admin/users', admin)).status, 403);
              const target = await own(a);
              await assert.rejects(
                app
                  .get(ProducersService)
                  .moderate(context, target.id, { version: target.version, status: 'approved' }),
                (error) => error.getStatus() === 403,
              );
            } finally {
              await db.query('UPDATE "User" SET role=\'admin\' WHERE id=$1', [context.user.id]);
            }
          },
        );
        await t.test('producción requiere un directorio privado absoluto explícito', () => {
          const previousEnv = process.env.NODE_ENV;
          const previousDirectory = process.env.MEDIA_DIRECTORY;
          try {
            process.env.NODE_ENV = 'production';
            delete process.env.MEDIA_DIRECTORY;
            assert.throws(() => new ProfileMediaService());
            process.env.MEDIA_DIRECTORY = 'relative-folder';
            assert.throws(() => new ProfileMediaService());
            process.env.MEDIA_DIRECTORY = mediaRoot;
            assert.doesNotThrow(() => new ProfileMediaService());
          } finally {
            if (previousEnv === undefined) delete process.env.NODE_ENV;
            else process.env.NODE_ENV = previousEnv;
            process.env.MEDIA_DIRECTORY = previousDirectory;
          }
        });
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
