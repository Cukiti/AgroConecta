import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { readdir, access, writeFile, readFile } from 'node:fs/promises';
import { withIsolatedPostgres, runNode, projectRoot } from './testing/postgres.mjs';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { PrismaService } = require('../apps/api/dist/prisma.service.js');
const { provisionAdmin } = require('../apps/api/dist/auth/provision-admin.js');
const { syncInitialCatalog } = require('../apps/api/dist/products/initial-catalog.js');
const { cleanupMedia } = require('../apps/api/dist/products/media-cleanup.js');
const { productPrivateSchema } = require('@agroconecta/contracts');
const sharp = require('sharp');

test(
  'B4: productos, stock exacto, media privada, moderación y limpieza aislada',
  { timeout: 180000 },
  async (t) => {
    await withIsolatedPostgres(async ({ url, connect, sandbox }) => {
      const keys = ['DATABASE_URL', 'WEB_ORIGIN', 'AUTH_CSRF_SECRET', 'MEDIA_DIRECTORY'];
      const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
      const origin = 'http://127.0.0.1:3000';
      const root = join(sandbox, 'media');
      Object.assign(process.env, {
        DATABASE_URL: url,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
        MEDIA_DIRECTORY: root,
      });
      const app = await NestFactory.create(AppModule, { logger: false, bodyParser: false });
      configureHttp(app);
      await app.listen(0, '127.0.0.1');
      const base = await app.getUrl();
      const db = await connect();
      const prisma = app.get(PrismaService);
      const password = `Frase ${randomBytes(20).toString('hex')}`;
      const request = (path, { body, method, headers = {}, cookie, csrf } = {}) =>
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
      async function register(email, role = 'producer') {
        assert.equal(
          (
            await request('/auth/register', {
              body: {
                email,
                password,
                name: email,
                role,
                ...(role === 'producer'
                  ? { producer: { businessName: email, location: 'Zona de ensayo' } }
                  : {}),
              },
            })
          ).status,
          201,
        );
      }
      async function login(email) {
        const r = await request('/auth/login', { body: { email, password } });
        assert.equal(r.status, 200);
        const data = await r.json();
        return { cookie: r.headers.getSetCookie()[0].split(';')[0], csrf: data.meta.csrfToken };
      }
      const profile = async (who) => (await (await request('/producer/profile', who)).json()).data;
      const own = async (who, id) => {
        const r = await request(`/producer/products/${id}`, who);
        assert.equal(r.status, 200);
        return productPrivateSchema.parse((await r.json()).data);
      };
      const create = (who, input) => request('/producer/products', { ...who, body: input });
      const update = (who, id, input) =>
        request(`/producer/products/${id}`, { ...who, method: 'PATCH', body: input });
      const remove = (who, id, version) =>
        request(`/producer/products/${id}`, { ...who, method: 'DELETE', body: { version } });
      const hide = (id, input) =>
        request(`/admin/products/${id}/visibility`, { ...admin, method: 'PATCH', body: input });
      async function upload(who, purpose = 'product') {
        const image = await sharp({
          create: { width: 12, height: 8, channels: 3, background: '#547735' },
        })
          .png()
          .toBuffer();
        const form = new FormData();
        form.set('purpose', purpose);
        form.set('file', new Blob([image], { type: 'image/png' }), 'imagen.png');
        const r = await fetch(base + '/api/v1/producer/media', {
          method: 'POST',
          headers: { Origin: origin, Cookie: who.cookie, 'X-CSRF-Token': who.csrf },
          body: form,
        });
        assert.equal(r.status, 201);
        return (await r.json()).data.id;
      }
      const input = (ids, extra = {}) => ({
        name: 'Producto de prueba',
        description: 'Descripción de prueba',
        price: '45.50',
        currency: 'DOP',
        stock: '12.345',
        categoryCode: 'frutas',
        unitCode: 'libra',
        imageAssetIds: ids,
        ...extra,
      });
      let a, b, c, admin, pending, approved, weight, countProduct, privateImage;
      try {
        await register('a@example.test');
        await register('b@example.test');
        await register('client@example.test', 'client');
        await provisionAdmin(prisma, {
          name: 'Admin fixture',
          email: 'admin@example.test',
          password,
        });
        a = await login('a@example.test');
        b = await login('b@example.test');
        c = await login('client@example.test');
        admin = await login('admin@example.test');
        pending = await profile(a);
        approved = await profile(b);
        assert.equal(
          (
            await request(`/admin/producers/${approved.id}/status`, {
              ...admin,
              method: 'PATCH',
              body: { version: approved.version, status: 'approved' },
            })
          ).status,
          200,
        );
        await t.test(
          'catálogo acordado: carga idempotente, conserva etiquetas/actividad y rechaza unidades incompatibles',
          async () => {
            assert.deepEqual(await syncInitialCatalog(prisma), {
              categoriesAdded: 4,
              unitsAdded: 6,
            });
            assert.deepEqual(await syncInitialCatalog(prisma), {
              categoriesAdded: 0,
              unitsAdded: 0,
            });
            await db.query(
              "UPDATE \"Category\" SET label='Etiqueta local',active=false WHERE code='frutas'",
            );
            await syncInitialCatalog(prisma);
            assert.equal(
              (await db.query('SELECT label,active FROM "Category" WHERE code=\'frutas\'')).rows[0]
                .active,
              false,
            );
            await db.query(
              "UPDATE \"Category\" SET label='Frutas',active=true WHERE code='frutas'",
            );
            await db.query(
              'UPDATE "Unit" SET kind=\'count\',"quantityScale"=0 WHERE code=\'libra\'',
            );
            await assert.rejects(syncInitialCatalog(prisma));
            await db.query(
              'UPDATE "Unit" SET kind=\'weight\',"quantityScale"=3 WHERE code=\'libra\'',
            );
            const categories = await request('/categories');
            assert.equal(categories.status, 200);
            assert.equal((await categories.json()).data.length, 4);
            const units = (await (await request('/units')).json()).data;
            assert.equal(units.find((u) => u.code === 'docena').quantityScale, 0);
            assert.equal(units.find((u) => u.code === 'quintal').quantityScale, 3);
          },
        );
        await t.test(
          'roles, CSRF/origen y DTO impiden alta ajena o privilegios inyectados',
          async () => {
            assert.equal((await request('/producer/products')).status, 401);
            assert.equal((await request('/producer/products', c)).status, 403);
            assert.equal((await request('/admin/products', a)).status, 403);
            const id = await upload(a);
            for (const extra of [
              { producerId: approved.id },
              { hiddenAt: new Date().toISOString() },
              { version: 1 },
            ])
              assert.equal((await create(a, input([id], extra))).status, 400);
            assert.equal((await create({ ...a, csrf: 'wrong' }, input([id]))).status, 403);
            assert.equal(
              (
                await request('/producer/products', {
                  ...a,
                  body: input([id]),
                  headers: { Origin: 'https://other.test' },
                })
              ).status,
              403,
            );
          },
        );
        await t.test(
          'pendiente prepara producto privado con decimales exactos e imágenes propias',
          async () => {
            privateImage = await upload(a);
            const r = await create(a, input([privateImage]));
            assert.equal(r.status, 201);
            const result = await r.json();
            weight = productPrivateSchema.parse(result.data);
            assert.equal(weight.derivedVisibility, 'producer_unavailable');
            assert.match(result.message, /privado/);
            assert.equal(weight.stock, '12.345');
            assert.equal(weight.price, '45.50');
            assert.equal(weight.producerId, pending.id);
            assert.equal((await request(`/media/${privateImage}`)).status, 404);
            assert.equal((await request(`/media/${privateImage}`, b)).status, 404);
            assert.equal((await request(`/media/${privateImage}`, a)).status, 200);
            assert.equal(
              (await prisma.product.findUnique({ where: { id: weight.id } })).stock.toString(),
              '12.345',
            );
          },
        );
        await t.test(
          'DOP/precio/stock/unidad/categoría e imágenes se validan sin redondear ni consumir cargas',
          async () => {
            const image = await upload(a);
            for (const extra of [
              { price: '0' },
              { price: '1.234' },
              { stock: '-1' },
              { stock: '1.2345' },
              { stock: '100000000000' },
              { currency: 'USD' },
              { unitCode: 'unknown' },
              { categoryCode: 'unknown' },
              { imageAssetIds: [] },
              { imageAssetIds: [image, image] },
            ])
              assert.equal((await create(a, input([image], extra))).status, 400);
            for (const stock of ['1.5', '1.000'])
              assert.equal(
                (await create(a, input([image], { unitCode: 'docena', stock }))).status,
                400,
              );
            const r = await create(a, input([image], { unitCode: 'docena', stock: '1' }));
            assert.equal(r.status, 201);
            countProduct = (await r.json()).data;
            assert.equal(
              (await update(a, countProduct.id, { version: countProduct.version, stock: '2.000' }))
                .status,
              400,
            );
            assert.equal((await own(a, countProduct.id)).stock, '1');
          },
        );
        await t.test(
          'media ajena/de perfil/caducada/reutilizada se deniega sin modificar otro producto',
          async () => {
            const other = await upload(b),
              photo = await upload(a, 'profile'),
              expired = await upload(a);
            await db.query(
              'UPDATE "MediaAsset" SET "createdAt"=CURRENT_TIMESTAMP-INTERVAL \'3 days\',"expiresAt"=CURRENT_TIMESTAMP-INTERVAL \'1 day\' WHERE id=$1',
              [expired],
            );
            for (const image of [other, photo, expired, privateImage])
              assert.equal((await create(a, input([image]))).status, 404);
            const r = await create(b, input([other]));
            assert.equal(r.status, 201);
            approved = (await r.json()).data;
            assert.equal(approved.derivedVisibility, 'public');
            assert.equal((await request(`/media/${other}`)).status, 200);
          },
        );
        await t.test(
          'propiedad indistinguible de inexistente y listados propios/paginación estricta',
          async () => {
            for (const id of [weight.id, randomUUID()]) {
              assert.equal((await request(`/producer/products/${id}`, b)).status, 404);
              assert.equal((await update(b, id, { version: 1, name: 'Ajeno' })).status, 404);
              assert.equal((await remove(b, id, 1)).status, 404);
            }
            const list = await request('/producer/products?page=1&pageSize=1', a);
            const data = await list.json();
            assert.equal(data.data.length, 1);
            assert.equal(data.meta.total, 2);
            assert.ok(data.data.every((p) => p.producerId === pending.id));
            assert.equal((await request('/producer/products?page=0', a)).status, 400);
            assert.deepEqual(
              (await (await request('/producer/products?page=2147483647&pageSize=100', a)).json())
                .data,
              [],
            );
          },
        );
        await t.test(
          'ediciones concurrentes detectan conflicto y stock cero se conserva como agotado',
          async () => {
            const results = await Promise.all([
              update(a, weight.id, { version: weight.version, stock: '0' }),
              update(a, weight.id, { version: weight.version, name: 'Cambio concurrente' }),
            ]);
            assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
            weight = await own(a, weight.id);
            const r = await update(a, weight.id, { version: weight.version, stock: '0' });
            assert.equal(r.status, 200);
            weight = (await r.json()).data;
            assert.equal(weight.availability, 'sold_out');
            assert.equal(weight.stock, '0');
            assert.equal(
              (await update(a, weight.id, { version: weight.version, unitCode: 'saco' })).status,
              400,
            );
          },
        );
        await t.test(
          'catálogo inactivo no invalida lectura/edición histórica; nuevas selecciones se rechazan',
          async () => {
            await db.query('UPDATE "Category" SET active=false WHERE code=\'frutas\'');
            await db.query('UPDATE "Unit" SET active=false WHERE code=\'libra\'');
            try {
              const r = await update(a, weight.id, {
                version: weight.version,
                name: 'Histórico',
                categoryCode: 'frutas',
              });
              assert.equal(r.status, 200);
              weight = (await r.json()).data;
              assert.equal((await own(a, weight.id)).category.code, 'frutas');
              const image = await upload(a);
              assert.equal((await create(a, input([image]))).status, 400);
              assert.equal(
                (await (await request('/categories')).json()).data.some(
                  (row) => row.code === 'frutas',
                ),
                false,
              );
            } finally {
              await db.query('UPDATE "Category" SET active=true WHERE code=\'frutas\'');
              await db.query('UPDATE "Unit" SET active=true WHERE code=\'libra\'');
            }
          },
        );
        await t.test(
          'reordenar/reemplazar imágenes es atómico; retiradas dejan de ser públicas',
          async () => {
            const image = await upload(b);
            const first = approved.images[0].id;
            let r = await update(b, approved.id, {
              version: approved.version,
              imageAssetIds: [image, first],
            });
            assert.equal(r.status, 200);
            approved = (await r.json()).data;
            assert.deepEqual(
              approved.images.map((v) => v.id),
              [image, first],
            );
            r = await update(b, approved.id, { version: approved.version, imageAssetIds: [image] });
            assert.equal(r.status, 200);
            approved = (await r.json()).data;
            assert.equal((await request(`/media/${first}`)).status, 404);
            assert.equal((await request(`/media/${image}`)).status, 200);
            assert.ok((await prisma.mediaAsset.findUnique({ where: { id: first } })).expiresAt);
          },
        );
        await t.test(
          'fallo de reemplazo SQL revierte campos, posiciones y referencias',
          async () => {
            const before = await own(b, approved.id),
              image = await upload(b);
            await db.query(
              `CREATE FUNCTION product_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture rollback'; END $$; CREATE TRIGGER product_fail BEFORE UPDATE ON "Product" FOR EACH ROW EXECUTE FUNCTION product_fail()`,
            );
            try {
              assert.equal(
                (
                  await update(b, approved.id, {
                    version: before.version,
                    name: 'No debe persistir',
                    imageAssetIds: [image],
                  })
                ).status,
                500,
              );
            } finally {
              await db.query(
                'DROP TRIGGER product_fail ON "Product"; DROP FUNCTION product_fail()',
              );
            }
            assert.deepEqual(await own(b, approved.id), before);
            assert.equal(await prisma.productImage.count({ where: { mediaAssetId: image } }), 0);
          },
        );
        await t.test(
          'ocultación exige motivo, registra evento atómico y la edición no levanta moderación',
          async () => {
            assert.equal(
              (await hide(approved.id, { version: approved.version, hidden: true })).status,
              400,
            );
            const results = await Promise.all([
              hide(approved.id, {
                version: approved.version,
                hidden: true,
                reason: 'Motivo de prueba',
              }),
              hide(approved.id, {
                version: approved.version,
                hidden: true,
                reason: 'Otro intento',
              }),
            ]);
            assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
            approved = await own(b, approved.id);
            assert.equal(approved.derivedVisibility, 'hidden');
            const savedReason = approved.hiddenReason;
            assert.ok(['Motivo de prueba', 'Otro intento'].includes(savedReason));
            assert.equal((await request(`/media/${approved.images[0].id}`)).status, 404);
            const r = await update(b, approved.id, {
              version: approved.version,
              name: 'Edición del dueño',
              stock: '9.125',
            });
            assert.equal(r.status, 200);
            approved = (await r.json()).data;
            assert.equal(approved.derivedVisibility, 'hidden');
            assert.equal(approved.hiddenReason, savedReason);
            assert.equal(
              (await hide(approved.id, { version: approved.version, hidden: false })).status,
              409,
            );
            assert.equal(
              await prisma.moderationEvent.count({ where: { productId: approved.id } }),
              1,
            );
          },
        );
        await t.test('fallo de auditoría no oculta ni incrementa versión', async () => {
          const before = await own(a, countProduct.id);
          await db.query(
            `CREATE FUNCTION hide_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture rollback'; END $$; CREATE TRIGGER hide_fail BEFORE INSERT ON "ModerationEvent" FOR EACH ROW EXECUTE FUNCTION hide_fail()`,
          );
          try {
            assert.equal(
              (
                await hide(before.id, {
                  version: before.version,
                  hidden: true,
                  reason: 'No persiste',
                })
              ).status,
              500,
            );
          } finally {
            await db.query(
              'DROP TRIGGER hide_fail ON "ModerationEvent"; DROP FUNCTION hide_fail()',
            );
          }
          assert.deepEqual(await own(a, before.id), before);
          assert.equal(await prisma.moderationEvent.count({ where: { productId: before.id } }), 0);
        });
        await t.test(
          'baja lógica idempotente conserva inventario/media; versiones obsoletas y futuras ediciones fallan',
          async () => {
            assert.equal((await remove(a, countProduct.id, countProduct.version + 10)).status, 409);
            assert.equal((await remove(a, countProduct.id, countProduct.version)).status, 204);
            const deleted = await own(a, countProduct.id);
            assert.equal(deleted.derivedVisibility, 'deleted');
            assert.equal(deleted.stock, '1');
            assert.equal(deleted.images.length, 1);
            assert.equal((await remove(a, countProduct.id, 1)).status, 204);
            assert.equal((await own(a, countProduct.id)).version, deleted.version);
            assert.equal(
              (await update(a, countProduct.id, { version: deleted.version, name: 'No' })).status,
              409,
            );
            assert.equal(
              (
                await hide(countProduct.id, {
                  version: deleted.version,
                  hidden: true,
                  reason: 'No',
                })
              ).status,
              409,
            );
            assert.equal((await request(`/media/${deleted.images[0].id}`)).status, 404);
          },
        );
        await t.test(
          'aprobar productor revela media preparada; suspender retira accesos y bloquea escrituras de sesión anterior',
          async () => {
            const p = await profile(a);
            assert.equal(
              (
                await request(`/admin/producers/${p.id}/status`, {
                  ...admin,
                  method: 'PATCH',
                  body: { version: p.version, status: 'approved' },
                })
              ).status,
              200,
            );
            assert.equal((await request(`/media/${privateImage}`)).status, 200);
            assert.equal((await own(a, weight.id)).derivedVisibility, 'public');
            assert.equal(
              (
                await request(`/admin/producers/${p.id}/status`, {
                  ...admin,
                  method: 'PATCH',
                  body: { version: p.version + 1, status: 'suspended', reason: 'Motivo' },
                })
              ).status,
              200,
            );
            assert.equal((await request(`/media/${privateImage}`)).status, 404);
            assert.equal((await request(`/media/${privateImage}`, a)).status, 200);
            assert.equal(
              (await update(a, weight.id, { version: weight.version, name: 'No permitido' }))
                .status,
              403,
            );
            assert.equal((await remove(a, weight.id, weight.version)).status, 403);
          },
        );
        await t.test(
          'administración filtra ocultos/bajas/productor y no expone credenciales ni claves de archivo',
          async () => {
            const r = await request(`/admin/products?producerId=${pending.id}&deleted=true`, admin);
            assert.equal(r.status, 200);
            const rows = await r.json();
            assert.equal(rows.data.length, 1);
            assert.equal(rows.data[0].id, countProduct.id);
            const hidden = await request('/admin/products?hidden=true&deleted=false', admin);
            assert.equal((await hidden.json()).data[0].id, approved.id);
            assert.equal((await request('/admin/products?hidden=1', admin)).status, 400);
            const all = await (await request('/admin/products', admin)).json();
            assert.equal(JSON.stringify(all).includes('storageKey'), false);
            assert.equal(JSON.stringify(all).includes('passwordHash'), false);
          },
        );
        await t.test(
          'limpieza seca/aplicada solo retira huérfanos caducados; referencias y archivos anteriores quedan intactos',
          async () => {
            const filesBefore = await readdir(root);
            const future = new Date(Date.now() + 3 * 24 * 60 * 60_000);
            const dry = await cleanupMedia(prisma, root, false, future);
            assert.ok(dry.candidates > 0);
            assert.equal(dry.retired, 0);
            assert.deepEqual((await readdir(root)).sort(), filesBefore.sort());
            const attached = await prisma.mediaAsset.findUnique({ where: { id: privateImage } });
            await db.query(
              'UPDATE "MediaAsset" SET "expiresAt"="createdAt"+INTERVAL \'1 hour\' WHERE id=$1',
              [privateImage],
            );
            const result = await cleanupMedia(prisma, root, true, future);
            assert.equal(result.errors, 0);
            assert.ok(result.retired > 0);
            assert.equal(
              (await prisma.mediaAsset.findUnique({ where: { id: privateImage } })).state,
              'ready',
            );
            await access(join(root, `${attached.storageKey}-full.webp`));
            assert.equal((await cleanupMedia(prisma, root, true, future)).retired, 0);
            assert.equal((await own(a, weight.id)).images.length, 1);
            assert.equal((await own(a, countProduct.id)).images.length, 1);
            const failed = await prisma.mediaAsset.findFirst({ where: { state: 'failed' } });
            assert.ok(failed);
            assert.equal((await request(`/media/${failed.id}`, admin)).status, 404);
          },
        );
        await t.test(
          'CLI de catálogo y limpieza seca usa la conexión aislada y no imprime credenciales',
          async () => {
            const env = { DATABASE_URL: url, MEDIA_DIRECTORY: root };
            const catalog = await runNode(
              [resolve(projectRoot, 'apps/api/dist/products/sync-catalog.js')],
              { env },
            );
            assert.equal(catalog.code, 0);
            assert.deepEqual(JSON.parse(catalog.stdout.trim()), {
              categoriesAdded: 0,
              unitsAdded: 0,
            });
            const cleanup = await runNode(
              [resolve(projectRoot, 'apps/api/dist/products/cleanup-media-cli.js')],
              { env },
            );
            assert.equal(cleanup.code, 0);
            assert.equal(JSON.parse(cleanup.stdout.trim()).mode, 'dry-run');
            assert.equal(
              (catalog.stdout + catalog.stderr + cleanup.stdout + cleanup.stderr).includes(url),
              false,
            );
          },
        );
        await t.test('clave de archivo manipulada nunca sale del directorio privado', async () => {
          const owner = await prisma.user.findUniqueOrThrow({
            where: { emailCanonical: 'b@example.test' },
          });
          const sentinel = join(sandbox, 'sentinel-full.webp');
          await writeFile(sentinel, 'preservar');
          const now = Date.now();
          const row = await prisma.mediaAsset.create({
            data: {
              ownerUserId: owner.id,
              purpose: 'product',
              state: 'ready',
              storageKey: '../sentinel',
              mime: 'image/webp',
              sizeBytes: 1,
              width: 1,
              height: 1,
              createdAt: new Date(now - 3 * 24 * 60 * 60_000),
              expiresAt: new Date(now - 24 * 60 * 60_000),
            },
          });
          const result = await cleanupMedia(prisma, root, true, new Date(now));
          assert.equal(result.errors, 1);
          assert.equal(result.retired, 0);
          assert.equal(await readFile(sentinel, 'utf8'), 'preservar');
          assert.equal(
            (await prisma.mediaAsset.findUnique({ where: { id: row.id } })).state,
            'ready',
          );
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
