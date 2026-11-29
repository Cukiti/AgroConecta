import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { withIsolatedPostgres } from './testing/postgres.mjs';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { PrismaService } = require('../apps/api/dist/prisma.service.js');
const { provisionAdmin } = require('../apps/api/dist/auth/provision-admin.js');
const { syncInitialCatalog } = require('../apps/api/dist/products/initial-catalog.js');
const { producerPublicSchema, productPublicSchema } = require('@agroconecta/contracts');
const sharp = require('sharp');
test(
  'B5: lecturas públicas reales, privacidad y disponibilidad',
  { timeout: 180000 },
  async (t) => {
    await withIsolatedPostgres(async ({ url, connect, sandbox }) => {
      const keys = ['DATABASE_URL', 'WEB_ORIGIN', 'AUTH_CSRF_SECRET', 'MEDIA_DIRECTORY'];
      const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
      const origin = 'http://127.0.0.1:3000';
      Object.assign(process.env, {
        DATABASE_URL: url,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
        MEDIA_DIRECTORY: join(sandbox, 'media'),
      });
      const app = await NestFactory.create(AppModule, { logger: false, bodyParser: false });
      configureHttp(app);
      await app.listen(0, '127.0.0.1');
      const base = await app.getUrl();
      const db = await connect();
      const prisma = app.get(PrismaService);
      const request = (path, { body, method, cookie, csrf } = {}) =>
        fetch(base + '/api/v1' + path, {
          method: method ?? (body === undefined ? 'GET' : 'POST'),
          headers: {
            ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json' }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const password = `Frase de ensayo ${randomBytes(16).toString('hex')}`;
      async function login(email) {
        const r = await request('/auth/login', { body: { email, password } });
        assert.equal(r.status, 200);
        const value = await r.json();
        return { cookie: r.headers.getSetCookie()[0].split(';')[0], csrf: value.meta.csrfToken };
      }
      async function producer(name, location = 'Zona pública') {
        const email = `${randomUUID()}@example.test`;
        assert.equal(
          (
            await request('/auth/register', {
              body: {
                name: 'Identidad privada',
                email,
                password,
                role: 'producer',
                producer: { businessName: name, location },
              },
            })
          ).status,
          201,
        );
        const auth = await login(email);
        const profile = (await (await request('/producer/profile', auth)).json()).data;
        return { auth, id: profile.id, email };
      }
      const moderate = async (who, status, version = 1) => {
        const r = await request(`/admin/producers/${who.id}/status`, {
          ...admin,
          method: 'PATCH',
          body: {
            version,
            status,
            ...(status === 'approved' ? {} : { reason: 'Motivo privado de prueba' }),
          },
        });
        assert.equal(r.status, 200);
      };
      async function upload(who, purpose = 'product') {
        const bytes = await sharp({
          create: { width: 10, height: 8, channels: 3, background: 'green' },
        })
          .png()
          .toBuffer();
        const form = new FormData();
        form.set('purpose', purpose);
        form.set('file', new Blob([bytes], { type: 'image/png' }), 'test.png');
        const r = await fetch(base + '/api/v1/producer/media', {
          method: 'POST',
          headers: { Origin: origin, Cookie: who.auth.cookie, 'X-CSRF-Token': who.auth.csrf },
          body: form,
        });
        assert.equal(r.status, 201);
        return (await r.json()).data.id;
      }
      async function product(who, stock = '2.125') {
        const image = await upload(who);
        const r = await request('/producer/products', {
          ...who.auth,
          body: {
            name: 'Producto público',
            description: 'Descripción del producto',
            price: '35.25',
            stock,
            currency: 'DOP',
            categoryCode: 'frutas',
            unitCode: 'libra',
            imageAssetIds: [image],
          },
        });
        assert.equal(r.status, 201);
        return (await r.json()).data;
      }
      let admin,
        a,
        b,
        empty,
        pending,
        rejected,
        suspended,
        inactive,
        visible,
        soldOut,
        hidden,
        deleted,
        prepared,
        other;
      try {
        await syncInitialCatalog(prisma);
        await provisionAdmin(prisma, {
          name: 'Admin fixture',
          email: 'admin@example.test',
          password,
        });
        admin = await login('admin@example.test');
        a = await producer('Finca A', 'Santiago');
        b = await producer('Finca A', 'Santiago Rodríguez');
        empty = await producer('Finca Z', 'Constanza');
        pending = await producer('Privada pendiente');
        rejected = await producer('Privada rechazada');
        suspended = await producer('Privada suspendida');
        inactive = await producer('Cuenta inactiva');
        for (const who of [a, b, empty, suspended, inactive]) await moderate(who, 'approved');
        await moderate(rejected, 'rejected');
        visible = await product(a);
        soldOut = await product(a, '0');
        hidden = await product(a);
        deleted = await product(a);
        prepared = await product(pending);
        other = await product(b);
        assert.equal(
          (
            await request(`/admin/products/${hidden.id}/visibility`, {
              ...admin,
              method: 'PATCH',
              body: {
                version: hidden.version,
                hidden: true,
                reason: 'Motivo de ocultación privado',
              },
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await request(`/producer/products/${deleted.id}`, {
              ...a.auth,
              method: 'DELETE',
              body: { version: deleted.version },
            })
          ).status,
          204,
        );
        await t.test(
          'productores aprobados/activos: orden estable por nombre e ID, paginación y sin foto opcional',
          async () => {
            await moderate(suspended, 'suspended', 2);
            await db.query('UPDATE "User" SET active=false WHERE "emailCanonical"=$1', [
              inactive.email,
            ]);
            const r = await request('/producers?page=1&pageSize=2');
            assert.equal(r.status, 200);
            const value = await r.json();
            assert.equal(value.meta.total, 3);
            assert.deepEqual(
              value.data.map((row) => row.id),
              [a.id, b.id].sort(),
            );
            assert.ok(value.data.every((row) => row.photo === null));
            const second = await (await request('/producers?page=2&pageSize=2')).json();
            assert.deepEqual(
              second.data.map((row) => row.id),
              [empty.id],
            );
            const all = await (await request('/producers')).json();
            assert.equal(all.data.length, 3);
            assert.equal(all.meta.pageSize, 20);
          },
        );
        await t.test('filtra por nombre y provincia exacta antes de paginar', async () => {
          const query = new URLSearchParams({ q: ' FÍNCA a ', province: 'Santiago', pageSize: '1' });
          const response = await request(`/producers?${query}`);
          assert.equal(response.status, 200);
          const value = await response.json();
          assert.equal(value.meta.total, 1);
          assert.deepEqual(value.data.map(({ id }) => id), [a.id]);
          query.set('province', 'Santiago Rodríguez');
          assert.deepEqual((await (await request(`/producers?${query}`)).json()).data.map(({ id }) => id), [b.id]);
          query.set('province', 'La Vega');
          query.set('q', 'finca');
          assert.deepEqual((await (await request(`/producers?${query}`)).json()).data.map(({ id }) => id), [empty.id]);
        });
        await t.test(
          'perfil público solo contiene campos permitidos; autenticarse no amplía esa respuesta',
          async () => {
            const photo = await upload(a, 'profile');
            const p = (await (await request('/producer/profile', a.auth)).json()).data;
            assert.equal(
              (
                await request('/producer/profile', {
                  ...a.auth,
                  method: 'PATCH',
                  body: {
                    version: p.version,
                    description: 'Descripción pública',
                    publicContact: 'Contacto explícito público',
                    photoAssetId: photo,
                  },
                })
              ).status,
              200,
            );
            const anon = await request(`/producers/${a.id}`);
            const data = (await anon.json()).data;
            producerPublicSchema.parse(data);
            assert.deepEqual(
              Object.keys(data).sort(),
              ['businessName', 'description', 'id', 'location', 'memberSince', 'photo', 'publicContact'].sort(),
            );
            assert.equal(data.publicContact, 'Contacto explícito público');
            assert.equal(data.photo.id, photo);
            assert.deepEqual(
              (await (await request(`/producers/${a.id}`, admin)).json()).data,
              data,
            );
            assert.deepEqual(
              (await (await request(`/producers/${a.id}`, a.auth)).json()).data,
              data,
            );
            assert.equal(JSON.stringify(data).includes(a.email), false);
          },
        );
        await t.test(
          'productor no público y UUID inexistente devuelven el mismo 404 incluso por enlace directo',
          async () => {
            for (const id of [pending.id, rejected.id, suspended.id, inactive.id, randomUUID()])
              for (const suffix of ['', '/products']) {
                const r = await request(`/producers/${id}${suffix}`);
                assert.equal(r.status, 404);
                const value = await r.json();
                assert.equal(value.error.code, 'NOT_FOUND');
                assert.equal(JSON.stringify(value).includes('Motivo privado'), false);
              }
          },
        );
        await t.test(
          'catálogo vacío es 200, catálogo ajeno no mezcla productos y paginación conserva conteos',
          async () => {
            const r = await request(`/producers/${a.id}/products?pageSize=1`);
            assert.equal(r.status, 200);
            const page = await r.json();
            assert.equal(page.meta.total, 2);
            assert.equal(page.data.length, 1);
            assert.ok(page.data.every((row) => row.producerId === a.id));
            for (const who of [empty]) {
              const r = await request(`/producers/${who.id}/products`);
              assert.equal(r.status, 200);
              const data = await r.json();
              assert.deepEqual(data.data, []);
              assert.equal(data.meta.totalPages, 0);
            }
            const bProducts = (await (await request(`/producers/${b.id}/products`)).json()).data;
            assert.deepEqual(
              bProducts.map((row) => row.id),
              [other.id],
            );
            assert.deepEqual(
              (
                await (
                  await request(`/producers/${a.id}/products?page=2147483647&pageSize=100`)
                ).json()
              ).data,
              [],
            );
          },
        );
        await t.test(
          'detalle completo: DOP, unidad, categoría, imágenes y productor sin datos privados',
          async () => {
            const r = await request(`/products/${visible.id}`);
            assert.equal(r.status, 200);
            const value = await r.json();
            const data = productPublicSchema.parse(value.data);
            assert.equal(data.price, '35.25');
            assert.equal(data.stock, '2.125');
            assert.equal(data.currency, 'DOP');
            assert.equal(data.unit.quantityScale, 3);
            assert.equal(data.category.code, 'frutas');
            assert.equal(data.images.length, 1);
            assert.equal(data.producer.id, a.id);
            for (const field of [
              'version',
              'hiddenAt',
              'deletedAt',
              'hiddenReason',
              'approvalStatus',
              'storageKey',
              'passwordHash',
              'emailCanonical',
            ])
              assert.equal(JSON.stringify(value).includes(`"${field}"`), false);
            assert.equal((await request(data.images[0].url.replace('/api/v1', ''))).status, 200);
          },
        );
        await t.test(
          'agotados permanecen en catálogo y detalle, no se confunden con ocultación/baja',
          async () => {
            const rows = (await (await request(`/producers/${a.id}/products`)).json()).data;
            assert.deepEqual(rows.map((row) => row.id).sort(), [visible.id, soldOut.id].sort());
            assert.equal(rows.find((row) => row.id === soldOut.id).availability, 'sold_out');
            const detail = (await (await request(`/products/${soldOut.id}`)).json()).data;
            assert.equal(detail.stock, '0');
            assert.equal(detail.availability, 'sold_out');
            for (const row of [hidden, deleted, prepared]) {
              assert.equal((await request(`/products/${row.id}`)).status, 404);
              assert.equal((await request(`/media/${row.images[0].id}`)).status, 404);
            }
          },
        );
        await t.test(
          'query/IDs inválidos y búsqueda futura se rechazan; no cookies ni caché pública persistente',
          async () => {
            for (const path of [
              '/producers?page=0',
              '/producers?pageSize=101',
              '/producers?province=Otra',
              '/producers/not-uuid',
              `/producers/${a.id}/products?page=1&page=2`,
              '/products/not-uuid',
            ])
              assert.equal((await request(path)).status, 400);
            for (const path of [
              '/producers',
              `/producers/${a.id}`,
              `/producers/${a.id}/products`,
              `/products/${visible.id}`,
            ]) {
              const r = await request(path);
              assert.equal(r.headers.get('cache-control'), 'no-store');
              assert.equal(r.headers.has('set-cookie'), false);
            }
          },
        );
        await t.test(
          'reconsultar refleja edición, cero y categorías/unidades históricas inactivas',
          async () => {
            assert.equal(
              (
                await request(`/producer/products/${visible.id}`, {
                  ...a.auth,
                  method: 'PATCH',
                  body: { version: visible.version, name: 'Nombre actualizado', stock: '1.001' },
                })
              ).status,
              200,
            );
            await db.query('UPDATE "Category" SET active=false WHERE code=\'frutas\'');
            await db.query('UPDATE "Unit" SET active=false WHERE code=\'libra\'');
            const data = (await (await request(`/products/${visible.id}`)).json()).data;
            assert.equal(data.name, 'Nombre actualizado');
            assert.equal(data.stock, '1.001');
            assert.equal(data.unit.code, 'libra');
            assert.equal(data.category.code, 'frutas');
          },
        );
        await t.test(
          'aprobación revela preparados; suspensión/ocultación/desactivación retiran nuevas lecturas',
          async () => {
            await moderate(pending, 'approved');
            assert.equal((await request(`/products/${prepared.id}`)).status, 200);
            assert.equal((await request(`/media/${prepared.images[0].id}`)).status, 200);
            const p = (await (await request('/producer/profile', a.auth)).json()).data;
            await moderate(a, 'suspended', p.version);
            assert.equal((await request(`/producers/${a.id}`)).status, 404);
            assert.equal((await request(`/producers/${a.id}/products`)).status, 404);
            assert.equal((await request(`/products/${visible.id}`)).status, 404);
            assert.equal((await request(`/media/${visible.images[0].id}`)).status, 404);
            const list = (await (await request('/producers')).json()).data;
            assert.equal(
              list.some((row) => row.id === a.id),
              false,
            );
            await db.query('UPDATE "User" SET active=false WHERE "emailCanonical"=$1', [
              pending.email,
            ]);
            assert.equal((await request(`/products/${prepared.id}`)).status, 404);
          },
        );
        await t.test(
          'consultas públicas no renuevan sesión y media no lista no produce detalle público',
          async () => {
            const sessionsBefore = await prisma.session.findMany({
              where: { user: { emailCanonical: b.email } },
              select: { lastUserActivityAt: true, absoluteExpiresAt: true },
            });
            await request('/producers', b.auth);
            await request(`/producers/${b.id}`, b.auth);
            await request(`/producers/${b.id}/products`, b.auth);
            assert.equal((await request(`/products/${other.id}`, b.auth)).status, 200);
            assert.deepEqual(
              await prisma.session.findMany({
                where: { user: { emailCanonical: b.email } },
                select: { lastUserActivityAt: true, absoluteExpiresAt: true },
              }),
              sessionsBefore,
            );
            // Isolated fixture simulates an incomplete imported record; it must be excluded.
            await db.query('UPDATE "User" SET role=\'client\' WHERE "emailCanonical"=$1', [b.email]);
            try {
              assert.equal((await request(`/producers/${b.id}`)).status, 404);
              assert.equal((await request(`/products/${other.id}`)).status, 404);
              assert.equal((await request(`/media/${other.images[0].id}`)).status, 404);
            } finally { await db.query('UPDATE "User" SET role=\'producer\' WHERE "emailCanonical"=$1', [b.email]); }
            const media = await prisma.mediaAsset.findUniqueOrThrow({
              where: { id: other.images[0].id },
            });
            await prisma.mediaAsset.update({ where: { id: media.id }, data: { state: 'failed' } });
            assert.equal((await request(`/products/${other.id}`)).status, 404);
            assert.equal((await request(`/media/${media.id}`)).status, 404);
            assert.deepEqual(
              (await (await request(`/producers/${b.id}/products`)).json()).data,
              [],
            );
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
