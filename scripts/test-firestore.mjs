import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID, randomBytes } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { withIsolatedPostgres } from './testing/postgres.mjs';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const useSupabase = process.env.TEST_MARKETPLACE_STORE === 'supabase';
if (!useSupabase && !process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))
  throw new Error('Requiere emulador loopback explícito');
// Dedicated demo project; never empties a database, and never loads a developer .env.
Object.assign(process.env, {
  DATABASE_PROVIDER: useSupabase ? 'supabase' : 'firestore',
  SHOPPING_DEMO_ENABLED: 'false',
  FIREBASE_PROJECT_ID: 'demo-agroconecta',
  AUTH_COOKIE_NAME: '__session',
  WEB_ORIGIN: 'http://127.0.0.1:3000',
  AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
  BREVO_API_KEY: '',
  SMTP_HOST: '',
  FIREBASE_MEDIA_LOCAL_DIRECTORY: await mkdtemp(join(tmpdir(), 'agro-fire-')),
});
const { NestFactory } = require('@nestjs/core');
const { FirestoreModule } = require('../apps/api/dist/firestore/firestore.module.js');
const { MarketplaceStore } = require('../apps/api/dist/firestore/marketplace-store.js');
const { FireDomain } = require('../apps/api/dist/firestore/domain.service.js');
const { FireAuth, digest } = require('../apps/api/dist/firestore/auth.service.js');
const { FireReset } = require('../apps/api/dist/firestore/reset.service.js');
const { FireMedia } = require('../apps/api/dist/firestore/media.service.js');
const { ResetMailer } = require('../apps/api/dist/auth/reset-mailer.js');
const { AuthClock } = require('../apps/api/dist/auth/auth.settings.js');
const { provisionFireAdmin } = require('../apps/api/dist/firestore/provision-admin.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const {
  productPrivateSchema,
  productPublicSchema,
  producerPublicSchema,
  checkoutQuoteSchema,
  checkoutResultSchema,
} = require('@agroconecta/contracts');
const sharp = require('sharp');

test(
  `${useSupabase ? 'PostgreSQL para Supabase' : 'Firestore'}: HTTP, transacciones, privacidad, media y recuperación`,
  { timeout: 180000 },
  async function runMarketplaceSuite(t, postgres = undefined) {
    if (useSupabase && !postgres)
      return withIsolatedPostgres((database) => runMarketplaceSuite(t, database));
    if (postgres) process.env.DATABASE_URL = postgres.url;
    const app = await NestFactory.create(FirestoreModule, {
      logger: false,
      bodyParser: false,
      abortOnError: false,
    });
    configureHttp(app);
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl(),
      store = app.get(MarketplaceStore),
      domain = app.get(FireDomain),
      auth = app.get(FireAuth);
    const getRow = (table, id) => store.run((tx) => tx.get(table, id));
    const listRows = (table, filters) => store.run((tx) => tx.list(table, filters));
    const clock = app.get(AuthClock),
      realNow = Date.now();
    let now = realNow;
    clock.now = () => new Date(now);
    const password = `Ensayo ${randomBytes(18).toString('hex')}`,
      email = () => `${randomUUID()}@example.test`;
    const request = (path, { body, method, cookie, csrf, headers = {} } = {}) =>
      fetch(base + '/api/v1' + path, {
        method: method ?? (body === undefined ? 'GET' : 'POST'),
        headers: {
          ...(body === undefined
            ? {}
            : { Origin: process.env.WEB_ORIGIN, 'Content-Type': 'application/json' }),
          ...(cookie ? { Cookie: cookie } : {}),
          ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const register = (mail, role = 'producer') =>
      request('/auth/register', {
        body: {
          name: 'Identidad privada',
          email: mail,
          password,
          role,
          ...(role === 'producer'
            ? { producer: { businessName: 'Finca de ensayo', location: 'Santiago' } }
            : {}),
        },
      });
    async function login(mail, pass = password) {
      const r = await request('/auth/login', { body: { email: mail, password: pass } });
      assert.equal(r.status, 200, await r.clone().text());
      const data = await r.json();
      assert.match(r.headers.getSetCookie()[0], /^__session=.*HttpOnly/);
      return {
        cookie: r.headers.getSetCookie()[0].split(';')[0],
        csrf: data.meta.csrfToken,
        user: data.data,
      };
    }
    async function data(path, who) {
      const r = await request(path, who);
      assert.equal(r.status, 200, await r.clone().text());
      return (await r.json()).data;
    }
    async function upload(who, purpose = 'product', orderId) {
      const bytes = await sharp({
        create: { width: 12, height: 8, channels: 3, background: '#567735' },
      })
        .png()
        .toBuffer();
      const form = new FormData();
      if (purpose !== 'order_message') form.set('purpose', purpose);
      form.set('file', new Blob([bytes], { type: 'image/png' }), 'foto.png');
      const path = purpose === 'order_message' ? `/orders/${orderId}/message-media` : '/producer/media';
      const r = await fetch(base + '/api/v1' + path, {
        method: 'POST',
        headers: { Origin: process.env.WEB_ORIGIN, Cookie: who.cookie, 'X-CSRF-Token': who.csrf },
        body: form,
      });
      assert.equal(r.status, 201, await r.clone().text());
      return (await r.json()).data.id;
    }
    const patch = (path, who, body) => request(path, { ...who, method: 'PATCH', body });
    let owner, other, admin, profile, product, asset;
    const ownerEmail = email(),
      adminEmail = email();
    try {
      await t.test('salud, reglas que deniegan acceso directo y catálogo aditivo', async () => {
        const health = await fetch(base + '/health');
        assert.equal(health.status, 200);
        assert.equal((await health.json()).provider, postgres ? 'supabase' : 'firestore');
        assert.deepEqual(await data('/shopping'), { enabled: false });
        assert.equal((await request('/products')).status, 404);
        await domain.syncCatalog();
        await domain.syncCatalog();
        assert.equal((await data('/categories')).length, 4);
        assert.equal((await data('/units')).length, 6);
        if (postgres) {
          const db = await postgres.connect();
          await db.query('CREATE ROLE marketplace_anon NOLOGIN');
          await db.query('SET ROLE marketplace_anon');
          await assert.rejects(db.query('SELECT * FROM agroconecta.documents'), { code: '42501' });
          await db.query('RESET ROLE');
        } else {
          const rest = await fetch(
            `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-agroconecta/databases/(default)/documents/users`,
          );
          assert.equal(rest.status, 403);
        }
      });
      await t.test('correo único bajo registro concurrente y sin autoaprobación', async () => {
        const results = await Promise.all([register(ownerEmail), register(ownerEmail)]);
        assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
        owner = await login(ownerEmail);
        profile = await data('/producer/profile', owner);
        assert.equal(profile.approvalStatus, 'pending');
        const e = email();
        assert.equal((await register(e)).status, 201);
        other = await login(e);
        await provisionFireAdmin(store, { name: 'Operador', email: adminEmail, password });
        admin = await login(adminEmail);
        await assert.rejects(
          provisionFireAdmin(store, { name: 'Operador', email: ownerEmail, password }),
        );
      });
      await t.test('origen, CSRF y roles; campos desconocidos rechazados', async () => {
        assert.equal(
          (
            await patch(
              '/producer/profile',
              { ...owner, csrf: undefined },
              { version: 1, description: 'Ensayo' },
            )
          ).status,
          403,
        );
        assert.equal((await request('/admin/users', owner)).status, 403);
        assert.equal((await request('/producer/profile')).status, 401);
        assert.equal(
          (await patch('/producer/profile', owner, { version: 1, role: 'admin' })).status,
          400,
        );
        const r = await request('/auth/login', {
          body: { email: ownerEmail, password },
          headers: { Origin: 'https://otro.example' },
        });
        assert.equal(r.status, 403);
      });
      await t.test('perfil/foto privados y control de versión concurrente', async () => {
        const photo = await upload(owner, 'profile');
        assert.equal((await request(`/media/${photo}`)).status, 404);
        const changes = await Promise.all([
          patch('/producer/profile', owner, {
            version: 1,
            description: 'Cosecha local',
            photoAssetId: photo,
          }),
          patch('/producer/profile', owner, { version: 1, description: 'Otra edición' }),
        ]);
        assert.deepEqual(changes.map((r) => r.status).sort(), [200, 409]);
        profile = await data('/producer/profile', owner);
        assert.equal((await request(`/producers/${profile.id}`)).status, 404);
      });
      await t.test('producto privado, imagen exclusiva y decimales exactos', async () => {
        asset = await upload(owner);
        const input = {
          name: 'Mangos',
          description: 'Cosecha de prueba',
          price: '100.50',
          currency: 'DOP',
          stock: '12.125',
          unitCode: 'libra',
          categoryCode: 'frutas',
          imageAssetIds: [asset],
        };
        let r = await request('/producer/products', { ...owner, body: input });
        assert.equal(r.status, 201, await r.clone().text());
        product = productPrivateSchema.parse((await r.json()).data);
        assert.equal(product.stock, '12.125');
        assert.equal((await request(`/products/${product.id}`)).status, 404);
        assert.equal((await request('/producer/products', { ...other, body: input })).status, 404);
        assert.equal((await request('/producer/products', { ...owner, body: input })).status, 404);
        const second = await upload(owner);
        assert.equal(
          (
            await request('/producer/products', {
              ...owner,
              body: { ...input, stock: '1.000', unitCode: 'docena', imageAssetIds: [second] },
            })
          ).status,
          400,
        );
        assert.equal((await request(`/producer/products/${product.id}`, other)).status, 404);
      });
      await t.test('fallo de auditoría revierte estado y versión', async () => {
        const original = store.run.bind(store);
        store.run = (operation) =>
          original(async (tx) => {
            const put = tx.put.bind(tx);
            tx.put = (table, row) => {
              if (table === 'moderation') throw new Error('Injected failure');
              put(table, row);
            };
            return operation(tx);
          });
        try {
          assert.equal(
            (
              await patch(`/admin/producers/${profile.id}/status`, admin, {
                version: profile.version,
                status: 'approved',
              })
            ).status,
            500,
          );
        } finally {
          store.run = original;
        }
        const after = await data('/producer/profile', owner);
        assert.equal(after.version, profile.version);
        assert.equal(after.approvalStatus, 'pending');
      });
      await t.test('aprobación atómica publica solo vistas permitidas y media', async () => {
        const r = await patch(`/admin/producers/${profile.id}/status`, admin, {
          version: profile.version,
          status: 'approved',
        });
        assert.equal(r.status, 200, await r.clone().text());
        profile = (await r.json()).data;
        const notices = await data('/notifications', owner);
        assert.ok(notices.some(n => n.kind === 'producer_approved'));
        const rejectionMail = email();
        assert.equal((await register(rejectionMail)).status, 201);
        const rejected = await login(rejectionMail);
        const rejectedProfile = await data('/producer/profile', rejected);
        const reviewPath = `/admin/productores/${rejectedProfile.id}`;
        const pendingNotice = (await data('/notifications', admin)).find(
          (notice) => notice.kind === 'producer_pending' && notice.href === reviewPath,
        );
        assert.equal(pendingNotice?.detail, rejectedProfile.businessName);
        assert.equal(pendingNotice.readAt, null);
        assert.equal((await patch(`/notifications/${pendingNotice.id}/read`, rejected, {})).status, 404);
        assert.equal((await patch('/notifications/read-all', { ...admin, csrf: undefined }, {})).status, 403);
        assert.equal((await patch('/notifications/read-all', admin, {})).status, 204);
        assert.ok((await data('/notifications', admin)).find((notice) => notice.id === pendingNotice.id).readAt);
        assert.equal((await data('/notifications', owner)).find((notice) => notice.kind === 'producer_approved').readAt, null);
        const producerDetail = await data(`/admin/producers/${rejectedProfile.id}`, admin);
        assert.equal(producerDetail.representative, 'Identidad privada');
        assert.equal('representative' in rejectedProfile, false);
        assert.equal((await patch('/admin/producers/' + rejectedProfile.id + '/status', admin,
          { status: 'rejected', version: rejectedProfile.version, reason: 'Datos de la finca incompletos' })).status, 200);
        const pendingMail = await listRows('notifications');
        assert.ok(pendingMail.some(n => n.recipientId === rejected.user.id && n.kind === 'producer_rejected' &&
          n.detail === 'Datos de la finca incompletos' && n.emailPending));
        const publicProfile = producerPublicSchema.parse(await data(`/producers/${profile.id}`));
        assert.ok(publicProfile.memberSince);
        const directory = new URLSearchParams({ q: 'FÍNCA de ensáyo', province: 'Santiago' });
        assert.ok((await data(`/producers?${directory}`)).some((row) => row.id === profile.id));
        directory.set('province', 'Santiago Rodríguez');
        assert.ok(!(await data(`/producers?${directory}`)).some((row) => row.id === profile.id));
        const view = productPublicSchema.parse(await data(`/products/${product.id}`));
        assert.equal(view.stock, '12.125');
        assert.equal((await request(`/media/${asset}`)).status, 200);
        const text = JSON.stringify(view);
        assert.ok(!text.includes(ownerEmail));
        assert.ok(!text.includes('passwordHash'));
        assert.ok(
          (await data(`/producers/${profile.id}/products`)).some((p) => p.id === product.id),
        );
        assert.equal((await listRows('moderation', [['producerId', profile.id]])).length, 1);
      });
      await t.test(
        'checkout simulado: importes exactos, conflictos, reintentos y última unidad',
        async () => {
          const quotePath = `/customer/checkout/${profile.id}`;
          assert.equal((await request(quotePath, owner)).status, 404);
          process.env.SHOPPING_DEMO_ENABLED = 'true';
          try {
            const firstEmail = email(),
              secondEmail = email();
            assert.equal((await register(firstEmail, 'client')).status, 201);
            assert.equal((await register(secondEmail, 'client')).status, 201);
            const buyer = await login(firstEmail),
              secondBuyer = await login(secondEmail);
            const productIds = [randomUUID(), randomUUID()];
            await store.run(async (tx) => {
              const source = await tx.get('products', product.id);
              const sourceImage = await tx.get('media', asset);
              for (const id of productIds) {
                const imageId = randomUUID();
                tx.put('products', {
                  ...source,
                  id,
                  price: '1.01',
                  stock: '0.5',
                  imageAssetIds: [imageId],
                });
                tx.put('media', {
                  ...sourceImage,
                  id: imageId,
                  association: { kind: 'product', id },
                });
              }
            });
            const setProduct = (fields) =>
              store.run(async (tx) => {
                const row = await tx.get('products', productIds[0]);
                tx.put('products', { ...row, ...fields });
              });
            const quoteFor = async (who) =>
              checkoutQuoteSchema.parse(await (await request(quotePath, who)).json()).data;
            const pay = (who, body) => request('/customer/checkout', { ...who, body });
            const verifyStock = async (expected) => {
              const stocks = await store.run(async (tx) =>
                Promise.all(productIds.map(async (id) => (await tx.get('products', id)).stock)),
              );
              assert.deepEqual(stocks, [expected, expected]);
            };
            const expectCode = async (response, code, status = 409) => {
              assert.equal(response.status, status);
              assert.equal((await response.json()).error.code, code);
            };
            for (const who of [buyer, secondBuyer]) {
              for (const id of productIds) {
                const added = await request(`/customer/cart/items/${id}`, {
                  ...who,
                  method: 'PUT',
                  body: { quantity: '0.5' },
                });
                assert.equal(added.status, 204);
              }
            }
            assert.equal((await request(quotePath)).status, 401);
            assert.equal((await request(quotePath, owner)).status, 403);
            const quote = await quoteFor(buyer);
            assert.deepEqual(
              quote.lines.map((line) => line.subtotal),
              ['0.51', '0.51'],
            );
            assert.equal(quote.total, '1.02');
            assert.equal(quote.pickupCost, '0.00');
            const input = {
              producerId: profile.id,
              summaryVersion: quote.summaryVersion,
              idempotencyKey: randomUUID(),
              paymentAction: 'approve',
            };
            const declined = { ...input, idempotencyKey: randomUUID(), paymentAction: 'decline' };
            assert.equal((await pay({ ...buyer, csrf: 'invalid' }, input)).status, 403);
            for (let n = 0; n < 2; n++) {
              assert.deepEqual(
                checkoutResultSchema.parse(await (await pay(buyer, declined)).json()).data,
                { outcome: 'declined' },
              );
            }
            await expectCode(
              await pay(buyer, { ...declined, paymentAction: 'approve' }),
              'IDEMPOTENCY_CONFLICT',
            );
            assert.equal((await listRows('orders', [['customerId', buyer.user.id]])).length, 0);
            assert.equal((await data('/customer/cart', buyer))[0].items.length, 2);
            await verifyStock('0.5');
            await setProduct({ price: '1.03' });
            await expectCode(await pay(buyer, input), 'CHECKOUT_CHANGED');
            assert.equal((await quoteFor(buyer)).total, '1.03');
            await setProduct({ price: '1.01', hiddenAt: Date.now() });
            await expectCode(await pay(buyer, input), 'CHECKOUT_UNAVAILABLE');
            await setProduct({ hiddenAt: null, stock: '0.25' });
            await expectCode(await pay(buyer, input), 'CHECKOUT_STOCK');
            await setProduct({ stock: '0.5' });
            await verifyStock('0.5');

            const otherInput = {
              ...input,
              summaryVersion: (await quoteFor(secondBuyer)).summaryVersion,
              idempotencyKey: input.idempotencyKey,
            };
            const responses = await Promise.all([
              pay(buyer, input),
              pay(buyer, input),
              pay(secondBuyer, otherInput),
            ]);
            assert.equal(responses[0].status, responses[1].status);
            const winnerIsFirst = responses[0].status === 200;
            const winner = winnerIsFirst ? buyer : secondBuyer,
              loser = winnerIsFirst ? secondBuyer : buyer;
            const winningInput = winnerIsFirst ? input : otherInput;
            const accepted = checkoutResultSchema.parse(
              await responses[winnerIsFirst ? 0 : 2].json(),
            ).data;
            assert.equal(accepted.outcome, 'approved');
            if (winnerIsFirst) assert.deepEqual((await responses[1].json()).data, accepted);
            await expectCode(responses[winnerIsFirst ? 2 : 0], 'CHECKOUT_STOCK');
            assert.deepEqual((await (await pay(winner, winningInput)).json()).data, accepted);
            await expectCode(
              await pay(winner, { ...winningInput, paymentAction: 'decline' }),
              'IDEMPOTENCY_CONFLICT',
            );
            await verifyStock('0');
            assert.deepEqual(await data('/customer/cart', winner), []);
            assert.equal((await data('/customer/cart', loser))[0].items.length, 2);
            const orders = await listRows('orders', [['customerId', winner.user.id]]);
            assert.equal(orders.length, 1);
            const [order] = orders;
            assert.equal(order.id, accepted.orderId);
            assert.equal(order.status, 'PENDING');
            assert.equal(order.total, '1.02');
            assert.deepEqual(
              order.lines.map((line) => line.unitPrice),
              ['1.01', '1.01'],
            );
            assert.deepEqual(order.payment, { mode: 'simulated', status: 'approved' });
            assert.equal(order.history[0].actorId, winner.user.id);
            assert.equal((await listRows('orders', [['customerId', loser.user.id]])).length, 0);
            const customerOrder = `/customer/orders/${order.id}`;
            const producerOrder = `/producer/orders/${order.id}`;
            const cancel = (who) => request(`${customerOrder}/cancel`, { ...who, body: {} });
            const advance = (who, status, fields = {}) =>
              patch(`${producerOrder}/status`, who, { status, ...fields });
            assert.equal((await request(customerOrder)).status, 401);
            assert.equal((await request(customerOrder, loser)).status, 404);
            assert.equal((await request(producerOrder, other)).status, 404);
            assert.equal((await advance(other, 'CONFIRMED')).status, 404);
            assert.equal((await cancel(loser)).status, 404);
            assert.equal((await cancel({ ...winner, csrf: 'invalid' })).status, 403);
            assert.equal((await data('/customer/orders', winner))[0].id, order.id);
            assert.deepEqual(await data('/customer/orders', loser), []);
            assert.equal((await data('/producer/orders', owner))[0].id, order.id);
            assert.deepEqual(await data('/producer/orders', other), []);
            const view = await data(customerOrder, winner);
            assert.equal(view.pickupNote, null);
            assert.equal(view.customerName, winner.user.name);
            assert.equal((await data('/producer/orders', owner))[0].customerName, winner.user.name);
            assert.equal(view.customerId, undefined);
            assert.equal(view.history[0].actorId, undefined);
            await expectCode(await advance(owner, 'DELIVERED'), 'INVALID_TRANSITION');
            // Incompatible stock must abort the entire cancellation.
            await setProduct({ stock: '99999999999.999' });
            await expectCode(await cancel(winner), 'ORDER_STOCK_CONFLICT');
            assert.equal((await data(customerOrder, winner)).status, 'PENDING');
            await setProduct({ stock: '0', deletedAt: Date.now() });
            await verifyStock('0');
            const cancelled = await Promise.all([
              cancel(winner),
              cancel(winner),
              advance(owner, 'CANCELLED'),
            ]);
            assert.deepEqual(
              cancelled.map((response) => response.status),
              [200, 200, 200],
            );
            await verifyStock('0.5');
            const cancelledView = await data(customerOrder, winner);
            assert.equal(cancelledView.status, 'CANCELLED');
            assert.equal(cancelledView.payment.status, 'voided');
            assert.deepEqual(
              cancelledView.history.map((event) => event.status),
              ['PENDING', 'CANCELLED'],
            );
            assert.equal((await request(`/products/${productIds[0]}`)).status, 404);
            await setProduct({ deletedAt: null });

            const repeatQuote = await quoteFor(loser);
            const nextOrder = (
              await (
                await pay(loser, {
                  ...input,
                  idempotencyKey: randomUUID(),
                  summaryVersion: repeatQuote.summaryVersion,
                })
              ).json()
            ).data;
            assert.equal(nextOrder.outcome, 'approved');
            const statusPath = `/producer/orders/${nextOrder.orderId}/status`;
            const customerPath = `/customer/orders/${nextOrder.orderId}`;
            const change = (status, fields = {}) => patch(statusPath, owner, { status, ...fields });
            assert.equal((await change('CONFIRMED')).status, 200);
            await expectCode(
              await request(`${customerPath}/cancel`, { ...loser, body: {} }),
              'INVALID_TRANSITION',
            );
            assert.equal((await change('PREPARING')).status, 200);
            assert.equal((await change('READY_FOR_PICKUP', { pickupNote: '   ' })).status, 400);
            assert.equal(
              (await change('READY_FOR_PICKUP', { pickupNote: 'x'.repeat(501) })).status,
              400,
            );
            assert.equal(
              (await change('READY_FOR_PICKUP', { pickupNote: 'Finca, sábado a las 9' })).status,
              200,
            );
            assert.equal((await data(customerPath, loser)).pickupNote, 'Finca, sábado a las 9');
            assert.equal((await request(customerPath, winner)).status, 404);
            const savedProfile = await store.run((tx) => tx.get('profiles', profile.id));
            await store.run(async (tx) =>
              tx.put('profiles', { ...savedProfile, approvalStatus: 'suspended' }),
            );
            try {
              assert.equal(
                (await data(`/producer/orders/${nextOrder.orderId}`, owner)).status,
                'READY_FOR_PICKUP',
              );
              await expectCode(await change('DELIVERED'), 'PRODUCER_NOT_ALLOWED', 403);
              assert.equal((await data(customerPath, loser)).status, 'READY_FOR_PICKUP');
            } finally {
              await store.run(async (tx) => tx.put('profiles', savedProfile));
            }
            assert.equal((await change('DELIVERED')).status, 200);
            const delivered = await data(customerPath, loser);
            assert.deepEqual(
              delivered.history.map((event) => event.status),
              ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'],
            );
            const listing = await request('/producer/orders?pageSize=1&page=2', owner);
            const page = await listing.json();
            assert.equal(page.meta.total, 2);
            assert.equal(page.meta.totalPages, 2);
            assert.equal(page.data.length, 1);
          } finally {
            process.env.SHOPPING_DEMO_ENABLED = 'false';
          }
        },
      );
      await t.test('el productor oculta su mercancía y el pedido sigue', async () => {
        const beforeOrders = (await listRows('orders')).sort((a, b) => a.id.localeCompare(b.id));
        assert.ok(beforeOrders.length >= 1);
        const productId = beforeOrders[0].lines[0].productId;
        const before = await data(`/producer/products/${productId}`, owner);
        assert.equal(before.hiddenAt, null);
        const hidden = await patch(`/producer/products/${productId}/visibility`, owner, {
          version: before.version,
          hidden: true,
        });
        assert.equal(hidden.status, 200, await hidden.clone().text());
        const view = (await hidden.json()).data;
        assert.equal(view.derivedVisibility, 'hidden');
        assert.equal(view.hiddenReason, null);
        assert.equal((await request(`/products/${productId}`)).status, 404);
        assert.ok(
          !(await data(`/producers/${profile.id}/products`)).some((item) => item.id === productId),
        );
        assert.equal(
          (
            await patch(`/producer/products/${productId}`, other, {
              version: view.version,
              stock: '1',
            })
          ).status,
          404,
        );
        assert.equal(
          (
            await patch(`/producer/products/${productId}/visibility`, other, {
              version: view.version,
              hidden: true,
            })
          ).status,
          404,
        );
        assert.equal(
          (
            await patch(`/producer/products/${productId}/visibility`, owner, {
              version: view.version,
              hidden: true,
            })
          ).status,
          409,
        );
        const savedOrders = (await listRows('orders')).sort((a, b) => a.id.localeCompare(b.id));
        assert.deepEqual(savedOrders, beforeOrders);
        assert.equal((await listRows('moderation', [['productId', productId]])).length, 0);
      });
      await t.test('pedido por presentación: mínimo, decimal, stock y última existencia', async () => {
        process.env.SHOPPING_DEMO_ENABLED = 'true';
        try {
          const cajaId = randomUUID();
          await store.run(async (tx) => {
            const source = await tx.get('products', product.id);
            const sourceImage = await tx.get('media', asset);
            const imageId = randomUUID();
            tx.put('media', {
              ...sourceImage,
              id: imageId,
              association: { kind: 'product', id: cajaId },
            });
            tx.put('products', {
              ...source,
              id: cajaId,
              name: 'Cajas T040',
              price: '10.00',
              stock: '6',
              unitCode: 'caja',
              quantityScale: 0,
              presentation: 'caja',
              piecesPerPresentation: '24',
              minimumQuantity: '5',
              imageAssetIds: [imageId],
              version: 1,
              hiddenAt: null,
              deletedAt: null,
            });
          });
          const firstMail = email();
          const secondMail = email();
          assert.equal((await register(firstMail, 'client')).status, 201);
          assert.equal((await register(secondMail, 'client')).status, 201);
          const buyer = await login(firstMail);
          const second = await login(secondMail);
          const put = (who, quantity) =>
            request(`/customer/cart/items/${cajaId}`, { ...who, method: 'PUT', body: { quantity } });
          assert.equal((await put(buyer, '4')).status, 400);
          assert.equal((await put(buyer, '4.5')).status, 400);
          assert.equal((await put(buyer, '7')).status, 400);
          assert.equal((await put(buyer, '5')).status, 204);
          assert.equal((await put(second, '5')).status, 204);
          const quote = checkoutQuoteSchema.parse(
            await (await request(`/customer/checkout/${profile.id}`, buyer)).json(),
          ).data;
          assert.equal(quote.lines[0].presentation, 'caja');
          assert.equal(quote.lines[0].quantity, '5');
          const paid = checkoutResultSchema.parse(
            await (
              await request('/customer/checkout', {
                ...buyer,
                body: {
                  producerId: profile.id,
                  summaryVersion: quote.summaryVersion,
                  idempotencyKey: randomUUID(),
                  paymentAction: 'approve',
                },
              })
            ).json(),
          ).data;
          assert.equal(paid.outcome, 'approved');
          assert.equal((await data(`/customer/orders/${paid.orderId}`, buyer)).lines[0].presentation, 'caja');
          assert.equal(
            (await data(`/producer/orders/${paid.orderId}`, owner)).lines[0].quantity,
            '5',
          );
          const rejected = await request(`/customer/checkout/${profile.id}`, second);
          assert.equal(rejected.status, 409);
          const failure = await rejected.json();
          assert.equal(failure.error.code, 'CHECKOUT_STOCK');
          assert.equal(failure.error.available, '1');
          assert.equal((await listRows('orders', [['customerId', second.user.id]])).length, 0);
          const libra = await request(`/customer/cart/items/${product.id}`, {
            ...buyer,
            method: 'PUT',
            body: { quantity: '1.5' },
          });
          assert.equal(libra.status, 204, await libra.clone().text());
        } finally {
          process.env.SHOPPING_DEMO_ENABLED = 'false';
        }
      });
      await t.test('chat del pedido: mismo hilo, ajeno rechazado y cerrado de solo lectura', async () => {
        process.env.SHOPPING_DEMO_ENABLED = 'true';
        const savedProfile = await store.run((tx) => tx.get('profiles', profile.id));
        try {
          const clientMail = email();
          const strangerMail = email();
          assert.equal((await register(clientMail, 'client')).status, 201);
          assert.equal((await register(strangerMail, 'client')).status, 201);
          const client = await login(clientMail);
          const stranger = await login(strangerMail);
          assert.equal(
            (
              await request(`/customer/favorites/${product.id}`, {
                ...client,
                method: 'PUT',
                body: {},
              })
            ).status,
            204,
          );
          assert.equal(
            (await data('/customer/favorites', client)).some((row) => row.id === product.id),
            true,
          );
          assert.equal(
            (
              await request(`/customer/favorites/${randomUUID()}`, {
                ...client,
                method: 'PUT',
                body: {},
              })
            ).status,
            404,
          );
          assert.equal(
            (
              await request(`/customer/favorites/${product.id}`, {
                ...owner,
                method: 'PUT',
                body: {},
              })
            ).status,
            403,
          );
          assert.equal(
            (
              await request(`/customer/favorites/${product.id}`, {
                ...client,
                method: 'DELETE',
                body: {},
              })
            ).status,
            204,
          );
          assert.equal(
            (await data('/customer/favorites', client)).some((row) => row.id === product.id),
            false,
          );
          const orderId = randomUUID();
          await store.run(async (tx) => {
            const sample = (await tx.list('orders'))[0];
            tx.put('orders', {
              ...sample,
              id: orderId,
              customerId: client.user.id,
              producerId: profile.id,
              status: 'PENDING',
              history: [{ status: 'PENDING', actorId: client.user.id, at: Date.now() }],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
          });
          const post = (who, scope, text) =>
            request(`/${scope}/orders/${orderId}/messages`, { ...who, method: 'POST', body: { text } });
          const list = (who, scope) => request(`/${scope}/orders/${orderId}/messages`, who);
          assert.equal(
            (await data('/producer/messages', owner)).find((row) => row.orderId === orderId).unseen,
            true,
          );
          assert.equal(
            (await data('/customer/messages', client)).find((row) => row.orderId === orderId).unseen,
            false,
          );
          assert.equal(
            (
              await request(`/producer/orders/${orderId}/seen`, {
                ...owner,
                method: 'POST',
                body: {},
              })
            ).status,
            204,
          );
          assert.equal(
            (await data('/producer/messages', owner)).find((row) => row.orderId === orderId).unseen,
            false,
          );
          assert.equal((await post(client, 'customer', '<b>Hola</b>')).status, 400);
          assert.equal((await post(client, 'customer', '¿A qué hora retiro?')).status, 201);
          assert.equal((await post(owner, 'producer', 'Sábado a las 9')).status, 201);
          const clientThread = await (await list(client, 'customer')).json();
          const producerThread = await (await list(owner, 'producer')).json();
          assert.deepEqual(
            clientThread.data.map((message) => message.text),
            producerThread.data.map((message) => message.text),
          );
          assert.deepEqual(clientThread.data.map((message) => message.text), [
            '¿A qué hora retiro?',
            'Sábado a las 9',
          ]);
          const clientInbox = await (await request('/customer/messages', client)).json();
          const producerInbox = await (await request('/producer/messages', owner)).json();
          const clientRow = clientInbox.data.find((row) => row.orderId === orderId);
          const producerRow = producerInbox.data.find((row) => row.orderId === orderId);
          assert.equal(clientRow.preview, 'Sábado a las 9');
          assert.equal(clientRow.from, 'producer');
          assert.equal(clientRow.unseen, true);
          assert.equal(producerRow.unseen, false);
          assert.equal(
            (
              await request(`/customer/orders/${orderId}/seen`, {
                ...client,
                method: 'POST',
                body: {},
              })
            ).status,
            204,
          );
          assert.equal(
            (await data('/customer/messages', client)).find((row) => row.orderId === orderId).unseen,
            false,
          );
          assert.equal(
            (
              await request(`/customer/orders/${orderId}/seen`, {
                ...stranger,
                method: 'POST',
                body: {},
              })
            ).status,
            404,
          );
          assert.equal(clientRow.closed, false);
          assert.equal(producerRow.title, 'Identidad privada');
          assert.equal(producerRow.preview, 'Sábado a las 9');
          assert.equal(
            (await (await request('/customer/messages', stranger)).json()).data.some(
              (row) => row.orderId === orderId,
            ),
            false,
          );
          assert.equal(
            (await (await request('/producer/messages', other)).json()).data.some(
              (row) => row.orderId === orderId,
            ),
            false,
          );
          assert.equal((await request('/producer/messages', client)).status, 403);
          assert.equal((await list(stranger, 'customer')).status, 404);
          assert.equal((await post(stranger, 'customer', 'Ajeno')).status, 404);
          assert.equal((await list(other, 'producer')).status, 404);
          assert.equal((await store.run((tx) => tx.get('orders', orderId))).status, 'PENDING');
          assert.equal(
            (await patch(`/producer/orders/${orderId}/status`, owner, { status: 'CONFIRMED' })).status,
            200,
          );
          assert.equal(
            (await data('/customer/messages', client)).find((row) => row.orderId === orderId).unseen,
            true,
          );
          assert.equal(
            (
              await request(`/customer/orders/${orderId}/rating`, {
                ...client,
                method: 'POST',
                body: { score: 4 },
              })
            ).status,
            409,
          );
          await store.run(async (tx) => {
            const order = await tx.get('orders', orderId);
            tx.put('orders', { ...order, status: 'DELIVERED' });
          });
          assert.equal((await post(client, 'customer', 'Tarde')).status, 409);
          assert.deepEqual(
            (await (await list(client, 'customer')).json()).data.map((message) => message.text),
            ['¿A qué hora retiro?', 'Sábado a las 9'],
          );
          const closedInbox = await (await request('/customer/messages', client)).json();
          const closedRow = closedInbox.data.find((row) => row.orderId === orderId);
          assert.equal(closedRow.closed, true);
          assert.equal(closedRow.preview, 'Sábado a las 9');
          assert.equal(
            (await request(`/customer/orders/${orderId}/rating`, { ...client, body: { score: 4 } })).status,
            409,
          );
          assert.equal(
            (await request(`/customer/orders/${orderId}/receipt`, { ...client, body: {} })).status,
            200,
          );
          const rated = await request(`/customer/orders/${orderId}/rating`, {
            ...client,
            method: 'POST',
            body: { score: 4 },
          });
          assert.equal(rated.status, 200, await rated.clone().text());
          assert.equal((await data(`/customer/orders/${orderId}`, client)).rating, 4);
          assert.equal((await data(`/producer/orders/${orderId}`, owner)).rating, 4);
          const published = await data(`/producers/${profile.id}`);
          assert.equal(published.ratingCount, 1);
          assert.equal(published.ratingAverage, 4);
          const overview = await data('/producer/overview', owner);
          assert.equal(overview.ratingCount, 1);
          assert.equal(overview.ratingAverage, 4);
          assert.equal(
            (
              await request(`/customer/orders/${orderId}/rating`, {
                ...client,
                method: 'POST',
                body: { score: 1 },
              })
            ).status,
            409,
          );
          assert.equal(
            (
              await request(`/customer/orders/${orderId}/rating`, {
                ...stranger,
                method: 'POST',
                body: { score: 5 },
              })
            ).status,
            404,
          );
          await store.run(async (tx) =>
            tx.put('profiles', { ...savedProfile, approvalStatus: 'suspended' }),
          );
          assert.equal((await list(owner, 'producer')).status, 200);
          assert.equal((await post(owner, 'producer', 'No debo escribir')).status, 403);
          const renamed = await request('/auth/account', {
            ...client,
            method: 'PATCH',
            body: { name: 'Ana Cliente' },
          });
          assert.equal(renamed.status, 200, await renamed.clone().text());
          assert.equal((await data('/auth/me', client)).name, 'Ana Cliente');
          assert.equal(
            (await request('/auth/account', { ...client, method: 'PATCH', body: { name: '<b>' } }))
              .status,
            400,
          );
        } finally {
          await store.run(async (tx) => tx.put('profiles', savedProfile));
          process.env.SHOPPING_DEMO_ENABLED = 'false';
        }
      });
      await t.test('yautía, reactivación, filtros, mayoreo, entrega, alertas y chat con imagen', async () => {
        process.env.SHOPPING_DEMO_ENABLED = 'true';
        try {
          const buyerEmail = email();
          assert.equal((await register(buyerEmail, 'client')).status, 201);
          const buyer = await login(buyerEmail);
          const created = await request('/producer/products', { ...owner, body: {
            name: 'Yautía del ensayo', description: 'Raíces frescas', price: '110', currency: 'DOP',
            stock: '100', categoryCode: 'tuberculos', presentation: 'saco',
            piecesPerPresentation: '400', minimumQuantity: '380', imageAssetIds: [await upload(owner)],
          } });
          assert.equal(created.status, 201, await created.clone().text());
          let item = (await created.json()).data;
          const owned = `/producer/products/${item.id}`;
          const publicPath = `/products/${item.id}`;
          const cartPath = `/customer/cart/items/${item.id}`;
          const add = (quantity) => request(cartPath, { ...buyer, method: 'PUT', body: { quantity } });
          assert.equal((await add('100')).status, 400);
          const availabilityQuery = '/products?q=yautia&categoryId=tuberculos&location=Santiago&minPrice=105&maxPrice=120';
          assert.deepEqual((await data(availabilityQuery + '&availability=below_minimum')).map((p) => p.id), [item.id]);
          assert.equal((await request('/products?minPrice=120&maxPrice=105')).status, 400);
          const edited = await patch(owned, owner, {
            version: item.version, minimumQuantity: '5',
            wholesaleTiers: [{ minimum: '6', price: '90' }, { minimum: '20', price: '80' }],
          });
          assert.equal(edited.status, 200, await edited.clone().text());
          item = (await edited.json()).data;
          assert.deepEqual((await data(availabilityQuery + '&availability=available')).map((p) => p.id), [item.id]);
          assert.equal((await data('/products?q=raices')).some((p) => p.id === item.id), true);
          assert.equal((await add('5.5')).status, 400);
          assert.equal((await add('6')).status, 204);

          let response = await patch(`${owned}/visibility`, owner, { version: item.version, hidden: true });
          assert.equal(response.status, 200);
          item = (await response.json()).data;
          assert.equal((await request(publicPath)).status, 404);
          response = await patch(`${owned}/visibility`, owner, { version: item.version, hidden: false });
          assert.equal(response.status, 200);
          item = (await response.json()).data;
          assert.equal((await request(publicPath)).status, 200);
          const moderation = `/admin/products/${item.id}/visibility`;
          response = await patch(moderation, admin, { version: item.version, hidden: true, reason: 'Ensayo' });
          assert.equal(response.status, 200);
          item = (await response.json()).data;
          assert.equal((await patch(`${owned}/visibility`, owner, { version: item.version, hidden: false })).status, 403);
          assert.equal((await patch(moderation, admin, { version: item.version, hidden: false })).status, 200);
          assert.equal((await request(publicPath)).status, 200);

          const solicitation = { productId: item.id, quantity: '150', note: 'Para una tienda' };
          response = await request('/wholesale-quotes', { ...buyer, body: solicitation });
          assert.equal(response.status, 201, await response.clone().text());
          const quoteId = (await response.json()).data.id;
          const quotePath = `/wholesale-quotes/${quoteId}`;
          assert.equal((await request(quotePath, other)).status, 404);
          assert.equal((await request('/wholesale-quotes', { ...buyer, body: solicitation })).status, 409);
          const offer = { total: '12000', deliveryDate: new Date(now + 172800000).toISOString().slice(0, 10) };
          assert.equal((await patch(quotePath, buyer, offer)).status, 403);
          assert.equal((await patch(quotePath, other, offer)).status, 404);
          assert.equal((await patch(quotePath, owner, offer)).status, 200);
          assert.equal((await data(quotePath, buyer)).offer.total, '12000.00');

          const deliveryId = randomUUID();
          const settings = { options: [
            { id: randomUUID(), mode: 'pickup', place: 'Entrada de la finca' },
            { id: deliveryId, mode: 'courier', place: 'Santiago', rateType: 'zone', rate: '75' },
            { id: randomUUID(), mode: 'own_delivery', place: 'Santiago', rateType: 'pound', rate: '3' },
          ] };
          assert.equal((await request('/producer/delivery', { ...owner, method: 'PUT', body: settings })).status, 200);
          const summary = await data(`/customer/checkout/${profile.id}?deliveryOptionId=${deliveryId}`, buyer);
          assert.deepEqual(summary.deliveryOptions.map((option) => option.mode), ['pickup', 'courier']);
          assert.equal(summary.subtotal, '540.00');
          assert.equal(summary.delivery.cost, '75.00');
          assert.equal(summary.total, '615.00');
          const purchase = {
            producerId: profile.id, deliveryOptionId: deliveryId, idempotencyKey: randomUUID(),
            summaryVersion: summary.summaryVersion, paymentAction: 'approve',
          };
          assert.equal((await request('/customer/checkout', { ...buyer, body: purchase })).status, 400);
          const body = { ...purchase, deliveryAddress: 'Calle de ensayo 10' };
          response = await request('/customer/checkout', { ...buyer, body });
          assert.equal(response.status, 200, await response.clone().text());
          const { orderId } = (await response.json()).data;
          assert.equal((await (await request('/customer/checkout', { ...buyer, body })).json()).data.orderId, orderId);
          const customerOrder = `/customer/orders/${orderId}`;
          const producerOrder = `/producer/orders/${orderId}`;
          assert.equal((await data(customerOrder, buyer)).deliveryAddress, body.deliveryAddress);
          assert.equal((await data(publicPath)).stock, '94');

          const reviewPath = customerOrder + '/reviews/' + item.id;
          const reviewBody = { score: 5, phrase: 'Llegó fresco', comment: 'Buena cosecha' };
          const publishReview = () => request(reviewPath, { ...buyer, method: 'PUT', body: reviewBody });
          assert.equal((await publishReview()).status, 409);

          const photo = await upload(buyer, 'order_message', orderId);
          assert.equal((await request(`/media/${photo}`, owner)).status, 404);
          response = await request(`${customerOrder}/messages`, { ...buyer, body: { imageId: photo } });
          assert.equal(response.status, 201, await response.clone().text());
          assert.equal((await data(`${producerOrder}/messages`, owner))[0].image.id, photo);
          assert.equal((await request(`/media/${photo}`, owner)).status, 200);
          assert.equal((await request(`/media/${photo}`)).status, 404);
          assert.equal((await request(`/media/${photo}`, other)).status, 404);
          assert.equal((await request(`/media/${photo}`, admin)).status, 404);
          assert.equal((await request(`${customerOrder}/messages`, { ...buyer, body: { imageId: photo } })).status, 400);

          const messagesPath = customerOrder + '/messages';
          const firstMessage = (await data(producerOrder + '/messages', owner))[0];
          assert.equal((await request(messagesPath, { ...buyer, body: { text: '¿A qué hora?' } })).status, 201);
          const secondMessage = (await data(producerOrder + '/messages', owner)).at(-1);
          const inboxEntry = async () => (await data('/producer/messages', owner)).find(row => row.orderId === orderId);
          const alerts = async () => (await data('/notifications?pageSize=100', owner)).filter(row =>
            row.kind === 'message' && row.href === '/productor/mensajes/' + orderId);
          const mark = lastMessageId => request(producerOrder + '/seen', { ...owner, body: { lastMessageId } });
          assert.equal((await alerts()).length, 1);
          assert.equal((await mark(firstMessage.id)).status, 204);
          assert.equal((await inboxEntry()).chatUnseen, true);
          assert.equal((await mark(secondMessage.id)).status, 204);
          assert.equal((await inboxEntry()).chatUnseen, false);
          assert.notEqual((await alerts())[0].readAt, null);
          assert.equal((await request(messagesPath, { ...buyer, body: { text: 'Gracias' } })).status, 201);
          assert.equal((await inboxEntry()).chatUnseen, true);
          assert.equal((await alerts()).length, 1);
          assert.equal((await alerts())[0].readAt, null);
          const { meta } = await (await request('/notifications', owner)).json();
          assert.ok(meta.unreadEvents < meta.unread);
          const window = await (await request(producerOrder + '/messages?limit=2', owner)).json();
          assert.equal(window.data.length, 2);
          assert.equal(window.hasEarlier, true);

          const status = (value) => patch(`${producerOrder}/status`, owner, { status: value });
          for (const value of ['CONFIRMED', 'PREPARING']) assert.equal((await status(value)).status, 200);
          assert.equal((await patch(`${producerOrder}/status`, owner, { status: 'READY_FOR_PICKUP', pickupNote: 'Entrada' })).status, 409);
          for (const value of ['SHIPPED', 'DELIVERED']) assert.equal((await status(value)).status, 200);
          assert.equal((await request(`${customerOrder}/receipt`, { ...buyer, body: {} })).status, 200);
          assert.ok((await data(customerOrder, buyer)).receivedAt);
          assert.equal((await publishReview()).status, 200);
          assert.equal((await publishReview()).status, 200);
          assert.equal((await request(customerOrder + '/reviews/' + randomUUID(), { ...buyer, method:'PUT', body:reviewBody })).status, 404);
          const publicReviews = await (await request(publicPath + '/reviews')).json();
          assert.equal(publicReviews.average, 5);
          for (const period of ['week', 'month', 'year']) {
            const sales = (await data('/producer/overview?period=' + period, owner)).sales;
            assert.ok(sales.topProducts.some(row => row.productId === item.id && row.revenue === '540.00'));
            assert.ok(sales.series.length > 0);
            const bucketTotal = sales.series.reduce((sum, point) => sum + Number(point.revenue.replace('.', '')), 0);
            assert.equal(bucketTotal, Number(sales.revenue.replace('.', '')));
            assert.ok(sales.topProducts.some(row => row.productId === item.id && row.photo));
            assert.equal((await data('/producer/overview?period=' + period, other)).sales.topProducts.some(row => row.productId === item.id), false);
          }
          assert.equal(publicReviews.meta.total, 1);
          assert.equal(publicReviews.data[0].orderId, undefined);
          const replyPath = producerOrder + '/reviews/' + item.id + '/reply';
          assert.equal((await request(replyPath, { ...other, method:'PUT', body:{reply:'Gracias'} })).status, 404);
          assert.equal((await request(replyPath, { ...owner, method:'PUT', body:{reply:'Gracias'} })).status, 200);
          assert.equal((await data(publicPath + '/reviews'))[0].reply, 'Gracias');
          const buyerNotifications = await data('/notifications', buyer);
          const payment = buyerNotifications.filter((n) => n.kind === 'payment_approved' && n.href.endsWith(orderId));
          assert.equal(payment.length, 1);
          assert.equal(payment[0].readAt, null);
          assert.ok(buyerNotifications.some((n) => n.kind === 'order_status' && n.title.includes('enviado')));
          assert.equal((await patch(`/notifications/${payment[0].id}/read`, owner, {})).status, 404);
          assert.equal((await patch(`/notifications/${payment[0].id}/read`, buyer, {})).status, 204);
          assert.ok((await data('/notifications', buyer)).find((n) => n.id === payment[0].id).readAt);
          const producerNotifications = await data('/notifications?pageSize=100', owner);
          assert.ok(producerNotifications.some((n) => n.kind === 'message' && n.href.includes(orderId)));
          assert.ok(producerNotifications.some((n) => n.kind === 'order_received' && n.href.endsWith(orderId)));
          assert.equal((await listRows('notifications')).filter((n) => n.emailPending && n.href.endsWith(orderId)).length, 2);
          assert.equal((await add('8')).status, 204);
          const cartBefore = await data('/customer/cart', buyer);
          const directItem = { productId: item.id, quantity:'5' };
          const directQuote = await data('/customer/checkout/' + profile.id + '?' + new URLSearchParams(directItem), buyer);
          assert.equal(directQuote.lines.length, 1);
          assert.equal(directQuote.lines[0].quantity, '5');
          const directBody = { producerId:profile.id, directItem, summaryVersion:directQuote.summaryVersion,
            idempotencyKey:randomUUID(), paymentAction:'approve' };
          const directResult = await request('/customer/checkout', {...buyer, body:directBody});
          assert.equal(directResult.status, 200);
          const directOrder = (await directResult.json()).data.orderId;
          assert.equal((await (await request('/customer/checkout', {...buyer, body:directBody})).json()).data.orderId, directOrder);
          const cartAfter = await data('/customer/cart', buyer);
          assert.equal(cartAfter[0].items[0].quantity, cartBefore[0].items[0].quantity);
          assert.equal((await data(publicPath)).stock, '89');
        } finally {
          process.env.SHOPPING_DEMO_ENABLED = 'false';
        }
      });
      await t.test('la reserva protege la última fracción, vence a los 15 minutos y libera el inventario', async () => {
        process.env.SHOPPING_DEMO_ENABLED = 'true';
        const startedAt = now;
        try {
          const quantity = '0.625';
          const created = await request('/producer/products', {
            ...owner,
            body: {
              name: 'Auyama por libra', description: 'Prueba de reserva fraccionada',
              price: '80.00', currency: 'DOP', stock: quantity, unitCode: 'libra',
              categoryCode: 'frutas', imageAssetIds: [await upload(owner)],
            },
          });
          assert.equal(created.status, 201, await created.clone().text());
          const productId = (await created.json()).data.id;
          const publicStock = async () => (await data(`/products/${productId}`)).stock;
          const path = `/customer/checkout/${profile.id}`;
          const reserve = (buyer, quote, options = {}) => request(path + '/reservation', {
            ...buyer, body: { summaryVersion: quote.summaryVersion, ...options },
          });
          const purchase = (buyer, body) => request('/customer/checkout', { ...buyer, body });
          const payment = (quote, extra = {}) => ({
            producerId: profile.id, paymentAction: 'approve', idempotencyKey: randomUUID(),
            summaryVersion: quote.summaryVersion, ...extra,
          });
          const success = async (response) => {
            assert.ok(response.ok, `${response.status} ${await response.clone().text()}`);
            return (await response.json()).data;
          };
          const conflict = async (response, code) => {
            assert.equal(response.status, 409, await response.clone().text());
            assert.equal((await response.json()).error.code, code);
          };

          const buyers = [];
          const quotes = [];
          for (let i = 0; i < 2; i++) {
            const mail = email();
            assert.equal((await register(mail, 'client')).status, 201);
            const buyer = await login(mail);
            assert.equal((await request(`/customer/cart/items/${productId}`, {
              ...buyer, method: 'PUT', body: { quantity },
            })).status, 204);
            buyers.push(buyer);
            quotes.push(await data(path, buyer));
          }
          assert.equal((await reserve({ ...buyers[0], csrf: undefined }, quotes[0])).status, 403);
          assert.equal(await publicStock(), quantity);
          const attempts = await Promise.all(buyers.map((buyer, i) => reserve(buyer, quotes[i])));
          const winner = attempts.findIndex((response) => response.ok);
          assert.notEqual(winner, -1, 'un comprador debe obtener la reserva');
          const loser = 1 - winner;
          await conflict(attempts[loser], 'CHECKOUT_STOCK');
          const hold = await success(attempts[winner]);
          assert.equal(Date.parse(hold.expiresAt), startedAt + 15 * 60000);
          assert.equal(await publicStock(), '0');
          assert.equal((await getRow('products', productId)).stock, quantity);
          await conflict(await purchase(buyers[loser], payment(quotes[loser])), 'CHECKOUT_STOCK');
          await conflict(await purchase(buyers[loser], payment(quotes[loser], {
            reservationId: hold.id,
          })), 'CHECKOUT_RESERVATION_EXPIRED');

          now += 3 * 60000;
          const refreshed = await data(path, buyers[winner]);
          assert.equal(refreshed.reservation.id, hold.id);
          assert.equal(refreshed.reservation.expiresAt, hold.expiresAt);
          const retried = await success(await reserve(buyers[winner], refreshed));
          assert.equal(retried.id, hold.id);
          assert.equal(retried.expiresAt, hold.expiresAt);
          now = Date.parse(hold.expiresAt) - 1;
          assert.equal(await publicStock(), '0');
          now++;
          assert.equal(await publicStock(), quantity);
          await conflict(await purchase(buyers[winner], payment(quotes[winner], {
            reservationId: hold.id,
          })), 'CHECKOUT_RESERVATION_EXPIRED');

          const next = await success(await reserve(buyers[loser], quotes[loser]));
          const decline = payment(quotes[loser], { paymentAction: 'decline', reservationId: next.id });
          assert.equal((await success(await purchase(buyers[loser], decline))).outcome, 'declined');
          assert.equal(await publicStock(), quantity);
          assert.equal((await data('/customer/cart', buyers[loser]))[0].items[0].quantity, quantity);

          const replaced = await success(await reserve(buyers[winner], quotes[winner]));
          assert.equal((await success(await purchase(buyers[loser], decline))).outcome, 'declined');
          assert.equal(await publicStock(), '0');
          const directItem = { productId, quantity: '0.375' };
          const direct = await data(path + '?' + new URLSearchParams(directItem), buyers[winner]);
          const smaller = await success(await reserve(buyers[winner], direct, { directItem }));
          assert.notEqual(smaller.id, replaced.id);
          assert.equal(await publicStock(), '0.25');
          await conflict(await purchase(buyers[winner], payment(quotes[winner], {
            reservationId: replaced.id,
          })), 'CHECKOUT_RESERVATION_EXPIRED');
          const remainingItem = { productId, quantity: '0.25' };
          const remainingQuote = await data(path + '?' + new URLSearchParams(remainingItem), buyers[loser]);
          const remainingHold = await success(await reserve(buyers[loser], remainingQuote, {
            directItem: remainingItem,
          }));
          assert.equal(await publicStock(), '0');
          const approved = payment(direct, { directItem, reservationId: smaller.id });
          const [first, replay] = await Promise.all([
            purchase(buyers[winner], approved).then(success),
            purchase(buyers[winner], approved).then(success),
          ]);
          assert.equal(first.outcome, 'approved');
          assert.equal(first.orderId, replay.orderId);
          assert.equal((await data('/customer/orders', buyers[winner])).length, 1);
          assert.equal((await data('/customer/orders', buyers[loser])).length, 0);
          assert.equal((await data('/customer/cart', buyers[winner]))[0].items[0].quantity, quantity);
          assert.equal((await getRow('products', productId)).stock, '0.25');
          assert.equal(await publicStock(), '0');
          const remainingPayment = payment(remainingQuote, {
            directItem: remainingItem, reservationId: remainingHold.id,
          });
          assert.equal((await success(await purchase(buyers[loser], remainingPayment))).outcome, 'approved');
          assert.equal((await getRow('products', productId)).stock, '0');
        } finally {
          now = startedAt;
          process.env.SHOPPING_DEMO_ENABLED = 'false';
        }
      });
      await t.test('inventario concurrente evita pérdida de actualizaciones', async () => {
        const rows = await Promise.all([
          patch(`/producer/products/${product.id}`, owner, { version: 1, stock: '0' }),
          patch(`/producer/products/${product.id}`, owner, { version: 1, stock: '7.001' }),
        ]);
        assert.deepEqual(rows.map((r) => r.status).sort(), [200, 409]);
        product = await data(`/producer/products/${product.id}`, owner);
        assert.equal(product.version, 2);
        assert.equal((await data(`/products/${product.id}`)).stock, product.stock);
      });
      await t.test('ocultación auditada retira detalle, catálogo y media', async () => {
        const r = await patch(`/admin/products/${product.id}/visibility`, admin, {
          version: product.version,
          hidden: true,
          reason: 'Revisión de prueba',
        });
        assert.equal(r.status, 200);
        product = (await r.json()).data;
        assert.equal((await request(`/products/${product.id}`)).status, 404);
        assert.equal((await request(`/media/${asset}`)).status, 404);
        assert.equal((await request(`/media/${asset}`, owner)).status, 200);
        assert.ok(
          !(await data(`/producers/${profile.id}/products`)).some((p) => p.id === product.id),
        );
        assert.equal((await listRows('moderation', [['productId', product.id]])).length, 1);
      });
      await t.test('baja lógica idempotente conserva referencias', async () => {
        const remove = () =>
          request(`/producer/products/${product.id}`, {
            ...owner,
            method: 'DELETE',
            body: { version: product.version },
          });
        assert.equal((await remove()).status, 204);
        assert.equal((await remove()).status, 204);
        assert.equal(
          (
            await patch(`/producer/products/${product.id}`, owner, {
              version: product.version,
              stock: '1',
            })
          ).status,
          409,
        );
        assert.equal((await getRow('media', asset)).association.id, product.id);
      });
      await t.test(
        'limpieza seca y aplicada conserva imágenes asociadas incluso tras baja',
        async () => {
          const id = await upload(owner);
          await store.run(async (tx) => {
            const row = await tx.get('media', id);
            tx.put('media', { ...row, expiresAt: now - 1 });
          });
          const media = app.get(FireMedia);
          assert.ok((await media.cleanup()).eligible >= 1);
          assert.equal((await request(`/media/${id}`, owner)).status, 200);
          assert.ok((await media.cleanup(true)).deleted >= 1);
          assert.equal((await request(`/media/${id}`, owner)).status, 404);
          assert.equal((await getRow('media', asset)).state, 'ready');
          assert.equal((await request(`/media/${asset}`, owner)).status, 200);
        },
      );
      await t.test('suspensión impide escrituras en sesión ya abierta', async () => {
        assert.equal(
          (
            await patch(`/admin/producers/${profile.id}/status`, admin, {
              version: profile.version,
              status: 'suspended',
              reason: 'Ensayo',
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await patch('/producer/profile', owner, {
              version: profile.version,
              description: 'Intento',
            })
          ).status,
          403,
        );
        assert.equal((await request(`/producers/${profile.id}`)).status, 404);
      });
      await t.test('recuperación consume token una vez y revoca todas las sesiones', async () => {
        const sent = [];
        const mailer = app.get(ResetMailer);
        mailer.assertConfigured = () => {};
        mailer.send = async (email, link) => {
          sent.push({ email, link });
        };
        assert.equal(
          (await request('/auth/password-reset/request', { body: { email: ownerEmail } })).status,
          202,
        );
        await app.get(FireReset).whenIdle();
        assert.equal(sent.length, 1);
        const token = new URL(sent[0].link).hash.split('=')[1];
        const check = () => request('/auth/password-reset/check', { body: { token } });
        assert.deepEqual((await (await check()).json()).data, { valid: true });
        const persisted = await getRow('resets', digest(token));
        assert.ok(!JSON.stringify(persisted).includes(token));
        mailer.send = async () => { throw new Error('SMTP temporalmente inaccesible'); };
        assert.equal((await request('/auth/password-reset/request', { body: { email: ownerEmail } })).status, 202);
        await app.get(FireReset).whenIdle();
        assert.equal((await getRow('resets', digest(token))).revokedAt, null);
        const replacement = `Nueva ${randomBytes(20).toString('hex')}`;
        const confirm = () =>
          request('/auth/password-reset/confirm', { body: { token, password: replacement } });
        const responses = await Promise.all([confirm(), confirm()]);
        assert.deepEqual(responses.map((r) => r.status).sort(), [200, 400]);
        assert.deepEqual((await (await check()).json()).data, { valid: false });
        assert.equal((await request('/auth/me', owner)).status, 401);
        owner = await login(ownerEmail, replacement);
      });
      await t.test('sondeo público no renueva sesión; inactividad expira', async () => {
        const raw = owner.cookie.split('=')[1],
          id = digest(raw),
          before = (await getRow('sessions', id)).lastUserActivityAt;
        now += 120000;
        await data('/producers');
        assert.equal((await getRow('sessions', id)).lastUserActivityAt, before);
        now += 31 * 60000;
        assert.equal((await request('/auth/me', owner)).status, 401);
        assert.ok((await getRow('sessions', id)).revokedAt);
      });
      await t.test('bloqueo persistido tras cinco credenciales incorrectas', async () => {
        for (let i = 0; i < 4; i++)
          assert.equal(
            (
              await request('/auth/login', {
                body: {
                  email: adminEmail,
                  password: 'Una contraseña incorrecta suficientemente larga',
                },
              })
            ).status,
            401,
          );
        assert.equal(
          (
            await request('/auth/login', {
              body: {
                email: adminEmail,
                password: 'Una contraseña incorrecta suficientemente larga',
              },
            })
          ).status,
          429,
        );
        assert.equal(
          (await request('/auth/login', { body: { email: adminEmail, password } })).status,
          429,
        );
      });
    } finally {
      await app.close();
    }
  },
);
