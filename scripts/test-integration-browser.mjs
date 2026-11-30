import { existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir, platform, release, arch } from 'node:os';
import { join } from 'node:path';
import { chromium, firefox, webkit, expect } from 'playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { startInbox } from './testing/smtp-inbox.mjs';
import { freePort } from './testing/postgres.mjs';
const require = createRequire(import.meta.url);
require('reflect-metadata');
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ''))
  throw new Error('Emulador loopback obligatorio');
Object.assign(process.env, {
  DATABASE_PROVIDER: 'firestore',
  FIREBASE_PROJECT_ID: 'demo-agroconecta-b7',
});
const { FirestoreStore } = require('../apps/api/dist/firestore/store.js');
const { digest } = require('../apps/api/dist/firestore/auth.service.js');
const { syncFireCatalog } = require('../apps/api/dist/firestore/catalog.js');
const { provisionFireAdmin } = require('../apps/api/dist/firestore/provision-admin.js');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function completeRegistration(page, role, values) {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  for (const [label, value] of [
    ['Nombre completo', values.name],
    ['Correo electrónico', values.email],
    ['Contraseña', values.password],
  ]) await page.getByLabel(label, { exact: true }).fill(value);
  if (role === 'Productor') {
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await page.getByLabel('Nombre de tu negocio o finca', { exact: true }).fill(values.business);
    await page.getByRole('combobox', { name: 'Provincia', exact: true }).selectOption(values.location);
  }
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
}

async function declineCheckout(page) {
  await page.route('**/api/v1/customer/checkout', (route) => route.continue({
    postData: { ...route.request().postDataJSON(), paymentAction: 'decline' },
  }), { times: 1 });
  await page.getByRole('button', { name: 'Reservar y confirmar pedido' }).click();
}

test(
  'B7: integración real Firestore/SMTP/DOM, accesibilidad y compatibilidad',
  { timeout: 600000 },
  async (t) => {
    const sandbox = await mkdtemp(join(tmpdir(), 'agro-b7-')),
      inbox = await startInbox();
    const origin = `http://127.0.0.1:${await freePort()}`,
      store = new FirestoreStore();
    const password = `Ensayo ${randomBytes(20).toString('hex')}`,
      adminEmail = `${randomUUID()}@example.test`;
    await syncFireCatalog(store);
    await provisionFireAdmin(store, { name: 'Admin B7', email: adminEmail, password });
    const child = spawn(process.execPath, ['scripts/serve-production.cjs'], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: new URL(origin).port,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
        AUTH_COOKIE_NAME: '__session',
        SHOPPING_DEMO_ENABLED: 'true',
        FIREBASE_MEDIA_LOCAL_DIRECTORY: join(sandbox, 'media'),
        BREVO_API_KEY: '',
        SMTP_HOST: '127.0.0.1',
        SMTP_PORT: String(inbox.port),
        SMTP_FROM: 'recuperacion@example.test',
        SMTP_USER: '',
        SMTP_PASSWORD: '',
      },
    });
    let output = '';
    child.stdout.on('data', (b) => (output += b));
    child.stderr.on('data', (b) => (output += b));
    const report = {
      date: new Date().toISOString(),
      environment: `${platform()} ${release()} ${arch()}; loopback; Firestore demo; SMTP RAM; sin interfaz`,
      checks: [],
      axe: [],
      browsers: [],
      errors: [],
    };
    const brave = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
    const scenarios = (
      process.platform === 'win32'
        ? [
            { name: 'Edge', engine: chromium, channel: 'msedge' },
            { name: 'Chrome', engine: chromium, channel: 'chrome' },
            ...(existsSync(brave) ? [{ name: 'Brave', engine: chromium, executablePath: brave }] : []),
            { name: 'Firefox Playwright', engine: firefox },
            { name: 'WebKit Playwright Windows', engine: webkit },
          ]
        : [
            { name: 'Chromium Playwright', engine: chromium },
            { name: 'Firefox Playwright', engine: firefox },
            { name: 'WebKit Playwright Linux', engine: webkit },
          ]
    ).filter((s) => !process.env.B7_BROWSER || s.name === process.env.B7_BROWSER);
    assert.ok(scenarios.length, 'El selector B7_BROWSER debe identificar un escenario real');
    async function audit(page, label) {
      await expect(page.locator('main')).toBeVisible();
      const undecorated = await page
        .locator('button')
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => {
              const symbol = node.closest('.quantity-step') && ['−', '+'].includes(node.textContent);
              const confirmation = node.closest('dialog.ui-dialog form[method=dialog]');
              const navigationIcon = node.matches('.header-trigger') && node.querySelector('.nav-glyph, .nav-avatar');
              const heart = node.matches('.favorite-heart') && node.querySelector('.favorite-heart-glyph');
              const thumbnail = node.closest('.detail-thumbnails') && node.querySelector('img');
              const tab = node.matches('[role="tab"][aria-selected][aria-controls]') && node.closest('[role="tablist"]');
              return !symbol && !confirmation && !navigationIcon && !heart && !thumbnail && !tab && !node.querySelector('.pixel-icon');
            })
            .map((node) => node.textContent),
        );
      assert.deepEqual(undecorated, [], `Controles con icono: ${label}`);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const violations = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      }));
      report.axe.push({ label, violations, incomplete: results.incomplete.map((v) => v.id) });
      assert.deepEqual(violations, [], `Accesibilidad: ${label}`);
    }
    async function responsive(page, label) {
      for (const width of [360, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
          .toBe(true);
        report.checks.push(`${label}: sin desbordamiento horizontal a ${width}px`);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    async function login(page, email, pass = password) {
      await page.goto(origin + '/iniciar-sesion');
      await page.getByLabel('Correo electrónico').fill(email);
      await page.getByLabel('Contraseña', { exact: true }).fill(pass);
      await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
      await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible();
    }
    async function shoppingJourney({
      browser,
      owner,
      visitor,
      product,
      producerId,
      business,
      label,
    }) {
      const otherProducer = randomUUID(),
        otherUser = randomUUID(),
        otherProduct = randomUUID();
      const pickupProducerEmail = `${otherUser}@example.test`;
      await store.run(async (tx) => {
        const profile = await tx.get('profiles', producerId);
        const user = await tx.get('users', profile.userId);
        const item = await tx.get('products', product.id);
        const photo = await tx.get('media', item.imageAssetIds[0]);
        const photoId = randomUUID();
        tx.put('users', {
          ...user,
          id: otherUser,
          producerId: otherProducer,
          emailCanonical: pickupProducerEmail,
        });
        tx.put('emails', { id: digest(pickupProducerEmail), userId: otherUser });
        tx.put('profiles', {
          ...profile,
          id: otherProducer,
          userId: otherUser,
          businessName: `${business} Cooperativa`,
          photoAssetId: null,
        });
        tx.put('products', {
          ...item,
          id: otherProduct,
          producerId: otherProducer,
          name: 'Plátanos T029',
          unitCode: 'docena',
          quantityScale: 0,
          stock: '3',
          imageAssetIds: [photoId],
        });
        tx.put('media', {
          ...photo,
          id: photoId,
          ownerUserId: otherUser,
          association: { kind: 'product', id: otherProduct },
        });
      });
      await owner.goto(origin + '/productor');
      await expect(owner.getByRole('heading', { name: business })).toBeVisible();
      await expect(owner.getByText('Aprobado', { exact: true })).toBeVisible();
      await expect(owner.getByRole('link', { name: 'Pedidos', exact: true })).toHaveAttribute(
        'href',
        '/productor/pedidos',
      );
      await responsive(owner, `${label}: panel de productor`);
      await audit(owner, `${label}: panel de productor`);
      assert.equal((await owner.request.get(origin + '/api/v1/customer/cart')).status(), 403);
      assert.equal((await visitor.request.get(origin + '/api/v1/customer/cart')).status(), 401);
      const query = new URLSearchParams({
        q: business,
        pageSize: '1',
        availability: 'available',
        categoryId: 'frutas',
      });
      const first = await visitor.request.get(`${origin}/api/v1/products?${query}`);
      const firstResult = await first.json();
      assert.equal(firstResult.meta.total, 2);
      query.set('page', '2');
      const secondResult = await (
        await visitor.request.get(`${origin}/api/v1/products?${query}`)
      ).json();
      assert.deepEqual(
        new Set([firstResult.data[0].id, secondResult.data[0].id]),
        new Set([product.id, otherProduct]),
      );
      await visitor.goto(origin + '/productos');
      const openFilters = async () => {
        if (visitor.viewportSize().width <= 920)
          await visitor.getByRole('button', { name: /^Filtros/ }).click();
      };
      await openFilters();
      await visitor.getByLabel('Producto o productor').fill('No existe ninguna cosecha con este nombre');
      await visitor.getByRole('button', {name: 'Buscar', exact: true}).click();
      await expect(visitor.getByText('No hay productos para estos filtros.')).toBeVisible();
      await visitor.locator('.catalog-results').getByRole('button', { name: 'Limpiar filtros', exact: true }).click();
      await expect(visitor.locator('[data-product-id]').first()).toBeVisible();
      await openFilters();
      await visitor.getByLabel('Producto o productor').fill(business);
      await visitor.getByLabel('Categoría').selectOption('frutas');
      await visitor.getByRole('button', { name: 'Buscar', exact: true }).click();
      await expect(visitor.getByText('2 productos', { exact: true })).toBeVisible();
      await responsive(visitor, `${label}: búsqueda pública`);
      await audit(visitor, `${label}: búsqueda pública`);
      const buyerContext = await browser.newContext();
      const secondContext = await browser.newContext();
      const pickupContext = await browser.newContext();
      try {
        const register = async (context) => {
          const email = `${randomUUID()}@example.test`;
          const registered = await context.request.post(origin + '/api/v1/auth/register', {
            headers: { Origin: origin },
            data: { role: 'client', name: 'Cliente de ensayo', email, password },
          });
          assert.equal(registered.status(), 201);
          return email;
        };
        const buyer = await buyerContext.newPage();
        await login(buyer, await register(buyerContext));
        const other = await secondContext.newPage();
        await login(other, await register(secondContext));
        await buyer.goto(origin + `/productos/${product.id}`);
        await buyer.getByLabel('Cantidad en Libra').fill('1.125');
        await buyer.getByRole('button', { name: 'Agregar al carrito' }).click();
        await expect(buyer.getByText('Cantidad guardada en tu carrito.')).toBeVisible();
        await buyer.getByRole('link', { name: 'Ver carrito', exact: true }).click();
        const field = buyer.getByLabel(/Cantidad de Mangos B7/);
        await expect(field).toHaveValue('1.125');
        await field.fill('2.125');
        await expect(buyer.getByText('Cantidad actualizada', { exact: true })).toBeVisible();
        await buyer.reload();
        await expect(field).toHaveValue('2.125');
        await other.goto(origin + '/carrito');
        await expect(other.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeVisible();
        const csrf = (await (await buyerContext.request.get(origin + '/api/v1/auth/me')).json())
          .meta.csrfToken;
        const url = origin + `/api/v1/customer/cart/items/${otherProduct}`;
        const put = (quantity, token = csrf) =>
          buyerContext.request.put(url, {
            headers: { Origin: origin, 'X-CSRF-Token': token },
            data: { quantity },
          });
        assert.equal((await put('1', 'invalid')).status(), 403);
        assert.equal((await put('1.5')).status(), 400);
        assert.equal((await put('4')).status(), 400);
        assert.equal((await put('2')).status(), 204);
        await buyer.reload();
        await expect(
          buyer.getByRole('heading', { name: `${business} Cooperativa`, exact: true }),
        ).toBeVisible();
        await expect(buyer.getByRole('heading', { name: business, exact: true })).toBeVisible();
        await responsive(buyer, `${label}: carrito`);
        await audit(buyer, `${label}: carrito`);
        const [stock1, stock2] = await store.run(async (tx) => [
          (await tx.get('products', product.id)).stock,
          (await tx.get('products', otherProduct)).stock,
        ]);
        assert.equal(stock1, '12.125');
        assert.equal(stock2, '3');
        await store.run(async (tx) =>
          tx.put('products', { ...(await tx.get('products', otherProduct)), hiddenAt: Date.now() }),
        );
        assert.equal((await put('1')).status(), 404);
        await buyer.reload();
        const unavailable = buyer
          .getByRole('article')
          .filter({ hasText: 'Producto fuera del catálogo' });
        await expect(unavailable).toBeVisible();
        await unavailable.getByRole('button', { name: 'Quitar producto no disponible del carrito' }).click();
        await expect(unavailable).toHaveCount(0);
        await expect(field).toHaveValue('2.125');
        report.checks.push(
          `${label}: búsqueda antes de paginar, carrito persistente por cuenta, dos productores, unidades, CSRF, producto oculto y stock intacto`,
        );
        await store.run(async (tx) =>
          tx.put('products', { ...(await tx.get('products', otherProduct)), hiddenAt: null }),
        );
        assert.equal((await put('1')).status(), 204);
        await buyer.reload();
        const group = buyer.locator('section').filter({
          has: buyer.getByRole('heading', { name: `${business} Cooperativa`, exact: true }),
        });
        await group.getByLabel(/Cantidad de/).fill('2');
        await group.getByRole('button', { name: 'Revisar compra' }).click();
        const summaryTotal = buyer.getByRole('complementary', { name: 'Resumen del pedido' }).locator('.purchase-total dd');
        await expect(summaryTotal).toHaveText('RD$201.00');
        await expect(buyer.getByText('AgroConecta no realiza cargos. Coordina el pago con el productor.')).toBeVisible();
        await expect(buyer.getByText('Modo demostración', { exact: true })).toHaveCount(0);
        await responsive(buyer, `${label}: checkout`);
        await audit(buyer, `${label}: checkout`);
        await buyer.getByRole('button', { name: 'Continuar a confirmar' }).click();
        const expiry = buyer.getByRole('timer');
        await expect(expiry).toBeVisible();
        const originalExpiry = await expiry.getAttribute('data-expires-at');
        await buyer.reload();
        await buyer.getByRole('button', { name: 'Continuar a confirmar' }).click();
        await expect(expiry).toHaveAttribute('data-expires-at', originalExpiry);
        await expect(buyer.getByRole('button', { name: 'Probar rechazo' })).toHaveCount(0);
        await declineCheckout(buyer);
        await expect(
          buyer.getByText('No se confirmó el pedido. Los productos siguen en tu carrito.'),
        ).toBeVisible();
        await buyer.getByRole('button', { name: 'Volver a reservar' }).click();
        await buyer.getByRole('button', { name: 'Reservar y confirmar pedido' }).click();
        await expect(
          buyer.getByRole('heading', { name: 'Pedido confirmado', exact: true }),
        ).toBeVisible();
        await buyer.getByRole('link', { name: 'Ver mi pedido' }).click();
        await expect(buyer.getByRole('heading', { name: 'Detalle del pedido' })).toBeVisible();
        await expect(buyer.getByText('Retiro RD$0.00', { exact: true })).toBeVisible();
        await expect(buyer.getByText(/Pago simulado/)).toHaveCount(0);
        const orderId = new URL(buyer.url()).pathname.split('/').at(-1);
        const pickup = await pickupContext.newPage();
        await login(pickup, pickupProducerEmail);
        await pickup.getByRole('link', { name: 'Panel del productor' }).click();
        await expect(pickup.locator('dl div').filter({ hasText: 'Pedidos pendientes' }).locator('dd')).toHaveText('1');
        await pickup.getByRole('navigation', { name: 'Panel del productor' })
          .getByRole('link', { name: 'Pedidos 1 pendiente', exact: true }).click();
        await expect(pickup.getByRole('heading', { name: 'Pedidos del productor' })).toBeVisible();
        await responsive(pickup, `${label}: lista de pedidos`);
        await audit(pickup, `${label}: lista de pedidos`);
        const tabs = pickup.getByRole('group', { name: 'Vista de pedidos' });
        const measureTabs = () => tabs.getByRole('button').evaluateAll((buttons) =>
          buttons.map(({ offsetLeft, offsetTop, offsetWidth, offsetHeight }) =>
            [offsetLeft, offsetTop, offsetWidth, offsetHeight]),
        );
        await pickup.setViewportSize({ width: 375, height: 900 });
        await pickup.evaluate(() => document.fonts.ready);
        await expect(tabs.getByRole('button', { name: 'Todos 1', exact: true })).toBeVisible();
        const tabBounds = await measureTabs();
        assert.equal(new Set(tabBounds.map(([, top]) => top)).size, 1);
        const ordersRequest = (url) => url.pathname === '/api/v1/producer/orders' && url.searchParams.get('view') === 'open';
        const delayed = Promise.withResolvers();
        await pickup.route(ordersRequest, async (route) => {
          await delayed.promise;
          await route.continue();
        }, { times: 1 });
        try {
          const openTab = tabs.getByRole('button', { name: 'En curso 1', exact: true });
          await pickup.emulateMedia({ reducedMotion: 'no-preference' });
          await openTab.hover();
          const restingBounds = await openTab.boundingBox();
          await pickup.mouse.down();
          try {
            assert.deepEqual(await openTab.boundingBox(), restingBounds);
            assert.equal(await openTab.evaluate((button) => getComputedStyle(button).transform), 'none');
          } finally {
            await pickup.mouse.up();
          }
          await expect(pickup.getByText('Cargando pedidos…', { exact: true })).toBeVisible();
          await expect(openTab).toHaveAttribute('aria-pressed', 'true');
          assert.deepEqual(await measureTabs(), tabBounds);
        } finally {
          delayed.resolve();
        }
        await expect(pickup.locator(`a[href="/productor/pedidos/${orderId}"]`)).toBeVisible();
        assert.deepEqual(await measureTabs(), tabBounds);
        report.checks.push(`${label}: los filtros de pedidos conservan posición y contadores durante una respuesta lenta`);
        await pickup.setViewportSize({ width: 1280, height: 900 });
        const producerOrder = pickup.locator(`a[href="/productor/pedidos/${orderId}"]`);
        await expect(producerOrder).toHaveAccessibleName(/^Ver pedido de .+ del /);
        await producerOrder.click();
        await pickup.getByRole('button', { name: 'Confirmar pedido', exact: true }).click();
        await pickup.getByRole('button', { name: 'Empezar preparación', exact: true }).click();
        await expect(
          pickup.getByRole('button', { name: 'Marcar listo para retiro', exact: true }),
        ).toBeDisabled();
        const note = 'Finca, sábado de 9 a 12';
        await pickup.getByLabel('Lugar y horario de retiro').fill(note);
        await pickup.getByRole('button', { name: 'Guardar lugar y horario' }).click();
        await expect(buyer.getByText(note, { exact: true })).toBeVisible({ timeout: 12000 });
        await pickup.getByRole('button', { name: 'Marcar listo para retiro', exact: true }).click();
        await expect(
          pickup.getByRole('status').filter({ hasText: 'Estado actualizado: Listo para retiro.' }),
        ).toBeVisible();
        await buyer.getByRole('button', { name: 'Actualizar pedido', exact: true }).click();
        await expect(buyer.getByText(note, { exact: true })).toBeVisible();
        const buyerTimeline = buyer.getByRole('list', { name: 'Estado del pedido', exact: true });
        await expect(buyerTimeline.locator('time')).toHaveCount(4);
        await expect(buyerTimeline.locator('[aria-current="step"]')).toContainText('Listo para retiro');
        await responsive(buyer, `${label}: seguimiento del pedido`);
        await audit(buyer, `${label}: seguimiento del pedido`);
        await pickup.getByRole('button', { name: 'Registrar retiro', exact: true }).click();
        await expect(
          pickup.getByRole('status').filter({ hasText: 'Estado actualizado: Entregado.' }),
        ).toBeVisible();
        await buyer.getByRole('button', { name: 'Actualizar pedido', exact: true }).click();
        await expect(buyerTimeline.locator('[aria-current="step"]')).toContainText('Entregado');
        await buyer.getByRole('link', { name: 'Volver a pedidos', exact: true }).click();
        await expect(buyer.locator(`a[href="/cuenta/pedidos/${orderId}"]`)).toHaveAccessibleName(/^Ver pedido de .+ del /);
        await buyer.goto(origin + '/carrito');
        await expect(field).toHaveValue('2.125');
        await expect(
          buyer.getByRole('heading', { name: `${business} Cooperativa`, exact: true }),
        ).toHaveCount(0);
        assert.equal(
          await store.run(async (tx) => (await tx.get('products', otherProduct)).stock),
          '1',
        );
        report.checks.push(
          `${label}: resumen RD$ y retiro, rechazo simulado, aprobación, descuento de stock y conservación del otro grupo`,
        );
        assert.equal((await put('1')).status(), 204);
        await buyer.reload();
        await group.getByRole('button', { name: 'Revisar compra' }).click();
        await buyer.getByRole('button', { name: 'Continuar a confirmar' }).click();
        await buyer.getByRole('button', { name: 'Reservar y confirmar pedido' }).click();
        await buyer.getByRole('link', { name: 'Ver mi pedido' }).click();
        await buyer.getByRole('button', { name: 'Cancelar pedido', exact: true }).click();
        await buyer.getByRole('dialog').getByRole('button', { name: 'Cancelar pedido', exact: true }).click();
        await expect(buyer.getByText('Cancelado', { exact: true }).first()).toBeVisible();
        assert.equal(
          await store.run(async (tx) => (await tx.get('products', otherProduct)).stock),
          '1',
        );
        report.checks.push(
          `${label}: comprador y productor siguen el pedido hasta retiro y cancelación repone inventario`,
        );
      } finally {
        await buyerContext.close();
        await secondContext.close();
        await pickupContext.close();
      }
    }
    try {
      for (let i = 0; i < 150 && !output.includes('AgroConecta ready'); i++) {
        if (child.exitCode !== null) throw new Error(output);
        await sleep(100);
      }
      assert.ok(output.includes('AgroConecta ready'), output);
      for (const scenario of scenarios)
        await t.test(scenario.name, { timeout: 150000 }, async () => {
          const browser = await scenario.engine.launch({
            headless: true,
            ...(scenario.channel ? { channel: scenario.channel } : {}),
            ...(scenario.executablePath ? { executablePath: scenario.executablePath } : {}),
          });
          const result = { name: scenario.name, version: browser.version(), outcome: 'failed' };
          report.browsers.push(result);
          const producerContext = await browser.newContext(),
            adminContext = await browser.newContext(),
            publicContext = await browser.newContext();
          const owner = await producerContext.newPage(),
            admin = await adminContext.newPage(),
            visitor = await publicContext.newPage();
          const errors = [];
          for (const page of [owner, admin, visitor])
            page.on('pageerror', (e) => errors.push(e.message));
          try {
            const home = await visitor.goto(origin + '/');
            assert.equal(home?.headers()['cache-control'], 'private, no-store');
            await expect(visitor.locator('.brand-tree:visible')).toBeVisible();
            const sellerRegister = visitor.getByRole('link', { name: 'Crear cuenta de productor', exact: true }).first();
            await expect(sellerRegister).toHaveAttribute('href', '/registro?rol=productor');
            await expect(visitor.getByRole('link', { name: 'Vender mi cosecha', exact: true })).toHaveCount(0);
            await responsive(visitor, `${scenario.name}: inicio con árbol`);
            await audit(visitor, `${scenario.name}: inicio pixel art`);
            await visitor.emulateMedia({ reducedMotion: 'reduce' });
            const explore = visitor.getByRole('link', {
              name: 'Explorar productores',
              exact: true,
            });
            await explore.focus();
            await expect
              .poll(() =>
                explore
                  .locator('.pixel-frames')
                  .evaluate((el) => getComputedStyle(el).animationName),
              )
              .toBe('none');
            await visitor.emulateMedia({ reducedMotion: 'no-preference' });
            report.checks.push(
              `${scenario.name}: árbol responsive, iconos decorativos y movimiento reducido`,
            );
            const mail = `${randomUUID()}@example.test`,
              business = `Finca ${scenario.name}`;
            await owner.goto(origin + '/registro');
            await owner.getByRole('button', { name: /^Productor/ }).click();
            await audit(owner, `${scenario.name}: registro`);
            await responsive(owner, `${scenario.name}: registro`);
            await completeRegistration(owner, 'Productor', {
              name: 'Productor de ensayo',
              email: mail,
              password,
              business,
              location: 'Santiago',
            });
            await audit(owner, `${scenario.name}: registro`);
            await responsive(owner, `${scenario.name}: registro`);
            await expect(
              owner.getByRole('heading', { name: 'Tu cuenta está creada' }),
            ).toBeVisible();
            await login(owner, mail);
            await owner.goto(origin + '/');
            const sellCrop = owner.getByRole('link', { name: 'Vender mi cosecha', exact: true }).first();
            await expect(sellCrop).toHaveAttribute('href', '/productor/productos/nuevo');
            await expect(owner.locator('a[href^="/registro"]')).toHaveCount(0);
            await owner.goto(origin + '/productor/perfil');
            await owner.getByLabel('Descripción', { exact: true }).fill('Cosecha local');
            await owner.getByRole('button', { name: 'Guardar perfil' }).click();
            await expect(owner.getByRole('status').filter({ hasText: /guardado/i })).toBeVisible();
            await expect(
              owner.getByRole('button', { name: 'Guardar perfil' }).locator('.pixel-icon'),
            ).toHaveAttribute('data-state', 'success');
            await audit(owner, `${scenario.name}: perfil`);
            await responsive(owner, `${scenario.name}: perfil`);
            const ownProfile = await producerContext.request.get(
              origin + '/api/v1/producer/profile',
            );
            const producerId = (await ownProfile.json()).data.id;
            await owner.goto(origin + '/productor');
            const addGoods = owner.getByRole('link', { name: 'Publicar producto', exact: true });
            await expect(addGoods).toBeVisible();
            await owner.setViewportSize({ width: 360, height: 900 });
            await expect(addGoods).toBeVisible();
            await expect
              .poll(() => owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
              .toBe(true);
            await owner.setViewportSize({ width: 1280, height: 900 });
            await owner.route('**/api/v1/categories', (route) =>
              route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: { code: 'INTERNAL_ERROR' } }),
              }),
            );
            await addGoods.click();
            await expect(owner).toHaveURL(origin + '/productor/productos/nuevo');
            await expect(owner.getByText(/No pudimos cargar las categorías/)).toBeVisible();
            await owner.unroute('**/api/v1/categories');
            await owner.getByRole('button', { name: 'Reintentar categorías' }).click();
            await expect(owner.locator('#categoryCode option[value="frutas"]')).toHaveCount(1);
            await expect(owner.getByText(/quedará privado/)).toBeVisible();
            await owner.getByLabel('Nombre', { exact: true }).fill('Sin foto');
            await owner.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(owner.getByRole('main').getByRole('alert')).toContainText(/al menos una foto/i);
            await expect(owner.getByLabel('Nombre', { exact: true })).toHaveValue('Sin foto');
            report.checks.push(
              `${scenario.name}: panel móvil abre el alta, explica la foto privada y conserva el formulario sin foto`,
            );
            await owner.getByLabel('Nombre', { exact: true }).fill('Cajas B7');
            await owner
              .getByLabel('Descripción', { exact: true })
              .fill('Cosecha ' + 'a'.repeat(150));
            await owner.getByLabel('Precio RD$ por presentación').fill('100.50');
            await owner.getByLabel('Cantidad disponible').fill('24');
            await owner.getByLabel('Mínimo para pedir').fill('5');
            await owner.getByLabel('Categoría', { exact: true }).selectOption('frutas');
            await owner.getByLabel('Presentación', { exact: true }).selectOption('caja');
            await owner.getByLabel('Piezas dentro').fill('24');
            const png = await require('sharp')({
              create: { width: 20, height: 12, channels: 3, background: '#547735' },
            })
              .png()
              .toBuffer();
            let mediaFailed = false;
            await owner.route('**/api/v1/producer/media', async (route) => {
              if (!mediaFailed) {
                mediaFailed = true;
                await route.fulfill({
                  status: 500,
                  contentType: 'application/json',
                  body: JSON.stringify({ error: { code: 'INTERNAL_ERROR' } }),
                });
                return;
              }
              await route.fallback();
            });
            await owner
              .getByLabel('Imágenes (una a cinco)')
              .setInputFiles({ name: 'mango-fallo.png', mimeType: 'image/png', buffer: png });
            await expect(owner.getByText(/No se pudo cargar la foto/)).toBeVisible();
            await expect(owner.getByLabel('Nombre', { exact: true })).toHaveValue('Cajas B7');
            await owner.unroute('**/api/v1/producer/media');
            await owner
              .getByLabel('Imágenes (una a cinco)')
              .setInputFiles({ name: 'mango.png', mimeType: 'image/png', buffer: png });
            await expect(owner.getByRole('button', { name: 'Quitar imagen 1' })).toBeVisible();
            await expect(
              owner
                .getByRole('button', { name: 'Guardar producto', exact: true })
                .locator('.pixel-icon'),
            ).toHaveAttribute('data-state', 'idle');
            await audit(owner, `${scenario.name}: editor`);
            await responsive(owner, `${scenario.name}: editor`);
            await owner.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(
              owner.getByRole('status').filter({ hasText: /Guardado privado/ }),
            ).toBeVisible();
            const products = await producerContext.request.get(
              origin + '/api/v1/producer/products',
            );
            const caja = (await products.json()).data[0];
            assert.equal(caja.stock, '24');
            assert.equal(caja.presentation, 'caja');
            assert.equal(caja.piecesPerPresentation, '24');
            assert.equal(caja.minimumQuantity, '5');
            await owner.goto(origin + '/productor/productos');
            const privateCard = owner.locator('article', {
              has: owner.getByRole('heading', { name: 'Cajas B7', exact: true }),
            });
            await expect(privateCard.getByText('Privado', { exact: true })).toBeVisible();
            await expect(privateCard.getByText('Presentación: Caja · 24 piezas')).toBeVisible();
            await expect(privateCard.getByText('RD$100.50')).toBeVisible();
            await expect(privateCard.getByText('Cantidad disponible: 24')).toBeVisible();
            await audit(owner, `${scenario.name}: mis productos`);
            await responsive(owner, `${scenario.name}: mis productos`);
            report.checks.push(
              `${scenario.name}: tarjeta privada con presentación, precio y stock`,
            );
            const libraId = randomUUID();
            await store.run(async (tx) => {
              const item = await tx.get('products', caja.id);
              const photo = await tx.get('media', item.imageAssetIds[0]);
              const photoId = randomUUID();
              const { presentation: _presentation, piecesPerPresentation: _pieces, minimumQuantity: _minimum, ...legacy } = item;
              tx.put('media', {
                ...photo,
                id: photoId,
                association: { kind: 'product', id: libraId },
              });
              tx.put('products', {
                ...legacy,
                id: libraId,
                name: 'Mangos B7',
                unitCode: 'libra',
                quantityScale: 3,
                stock: '12.125',
                imageAssetIds: [photoId],
              });
            });
            const product = { id: libraId };
            await visitor.goto(origin + `/productos/${caja.id}`);
            await expect(
              visitor.getByRole('heading', { name: 'Producto no disponible' }),
            ).toBeVisible();
            await login(admin, adminEmail);
            await admin.goto(origin + '/');
            await expect(admin.getByRole('link', { name: 'Administración', exact: true })).toHaveAttribute('href', '/admin/productores');
            await expect(admin.getByRole('link', { name: 'Vender mi cosecha', exact: true })).toHaveCount(0);
            await expect(admin.locator('a[href^="/registro"]')).toHaveCount(0);
            await admin.goto(origin + '/notificaciones');
            const pendingNotice = admin.getByRole('listitem').filter({ hasText: business });
            await expect(pendingNotice.getByRole('heading', { name: 'Finca pendiente de revisión' })).toBeVisible();
            await pendingNotice.getByRole('link', { name: /^Finca pendiente de revisión/ }).click();
            await expect(admin).toHaveURL(origin + `/admin/productores/${producerId}`);
            await expect(
              admin.getByRole('heading', { name: `Revisar: ${business}` }),
            ).toBeVisible();
            const review = admin.getByRole('dialog', { name: `Revisar: ${business}` });
            await review.getByRole('button', { name: 'Cerrar', exact: true }).click();
            const tabs = admin.getByRole('navigation', { name: 'Secciones de administración' });
            const tab = (name) => tabs.getByRole('link', { name, exact: true });
            await tab('Usuarios').click();
            await expect(
              admin.getByRole('heading', { name: 'Usuarios', exact: true }),
            ).toBeVisible();
            await tab('Productores').click();
            await admin.getByRole('link', { name: `Revisar ${business}`, exact: true }).click();
            await expect(admin.getByRole('heading', { name: `Revisar: ${business}` })).toBeVisible({
              timeout: 3000,
            });
            report.checks.push(
              `${scenario.name}: revisión → usuarios → productores → revisión del mismo productor`,
            );
            await expect(admin).toHaveURL(origin + `/admin/productores/${producerId}`);
            await admin.keyboard.press('Escape');
            await expect(review).toHaveCount(0);
            await expect(admin.getByRole('button', { name: /^Pendientes/ })).toHaveAttribute('aria-pressed', 'true');
            await expect(admin.getByRole('link', { name: `Revisar ${business}`, exact: true })).toBeFocused();
            await admin.getByRole('link', { name: `Revisar ${business}`, exact: true }).focus();
            await admin.keyboard.press('Enter');
            await expect(review).toBeVisible();
            await admin.goBack();
            await expect(admin).toHaveURL(origin + '/admin/productores');
            await expect(review).toHaveCount(0);
            await admin.goForward();
            await expect(review).toBeVisible();
            report.checks.push(
              `${scenario.name}: filtro y reapertura por teclado, URLs de secciones y atrás/adelante`,
            );
            await audit(admin, `${scenario.name}: revisión administrativa`);
            await responsive(admin, `${scenario.name}: revisión administrativa`);
            await review.getByRole('button', { name: 'Aprobar productor', exact: true }).click();
            await review.getByRole('button', { name: 'Confirmar aprobación', exact: true }).click();
            await expect(
              admin.getByRole('status').filter({ hasText: 'Estado actualizado y registrado.' }),
            ).toBeVisible();
            await visitor.goto(origin + '/productos');
            await expect(visitor.getByRole('heading', { name: 'Cajas B7' })).toBeVisible();
            await expect(visitor.getByText('Presentación: Caja · 24 piezas')).toBeVisible();
            await expect(visitor.getByRole('heading', { name: 'Mangos B7' })).toBeVisible();
            const buyerContext = await browser.newContext();
            try {
              const buyerEmail = `${randomUUID()}@example.test`;
              const buyerRegistered = await buyerContext.request.post(origin + '/api/v1/auth/register', {
                headers: { Origin: origin, 'Content-Type': 'application/json' },
                data: {
                  role: 'client',
                  name: 'Cliente de cajas',
                  email: buyerEmail,
                  password,
                },
              });
              assert.equal(buyerRegistered.status(), 201);
              const buyer = await buyerContext.newPage();
              buyer.on('pageerror', (error) => errors.push(error.message));
              await buyer.goto(origin + '/productos/' + caja.id);
              await buyer.getByLabel('Cantidad en cajas').fill('6');
              await buyer.getByRole('button', { name: 'Comprar ahora' }).click();
              const registerHref = await buyer.getByRole('link', { name: 'Regístrate' }).getAttribute('href');
              assert.equal(new URL(registerHref, origin).searchParams.get('quantity'), '6');
              await buyer.getByLabel('Correo electrónico').fill(buyerEmail);
              await buyer.getByLabel('Contraseña', { exact: true }).fill(password);
              await buyer.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
              await expect(buyer.getByRole('heading', { name: 'Confirmar compra' })).toBeVisible();
              await expect(buyer.getByText(/6 cajas × RD\$/)).toBeVisible();
              await buyer.getByRole('button', { name: 'Continuar a confirmar' }).click();
              await declineCheckout(buyer);
              await expect(buyer.getByText('No se confirmó el pedido. Puedes volver a intentarlo.')).toBeVisible();
              await buyer.goto(origin + '/');
              await expect(buyer.getByRole('main').getByRole('link', { name: 'Mi cuenta', exact: true })).toHaveAttribute('href', '/cuenta');
              await expect(buyer.getByRole('link', { name: 'Vender mi cosecha', exact: true })).toHaveCount(0);
              await expect(buyer.locator('a[href^="/registro"]')).toHaveCount(0);
              report.checks.push(`${scenario.name}: inicio y pie muestran el acceso correspondiente a visitante, productor, administración y cliente`);
              await buyer.goto(origin + `/productos/${caja.id}`);
              const amount = buyer.getByLabel('Cantidad en cajas');
              const addBoxes = buyer.getByRole('main').getByRole('button', { name: 'Agregar al carrito', exact: true });
              await expect(addBoxes).toHaveCount(1);
              await amount.fill('4');
              await expect(buyer.locator('#quantity-status')).toContainText('El mínimo es 5 cajas');
              await expect(addBoxes).toHaveCount(1);
              await expect(addBoxes).toBeDisabled();
              await amount.fill('5.5');
              await expect(buyer.locator('#quantity-status')).toContainText(/cantidad entera/i);
              await amount.fill('25');
              await expect(buyer.locator('#quantity-status')).toContainText('Quedan 24 cajas');
              await buyer.getByText('Solicitar cotización por volumen', { exact: true }).click();
              await buyer.getByLabel('Cantidad a cotizar (Caja)').fill('25');
              await buyer.getByLabel('Detalles para el productor (opcional)').fill('Compra de ensayo');
              await buyer.getByRole('button', { name: 'Enviar solicitud' }).click();
              const offerLink = buyer.getByRole('link', { name: 'Ver cotización' });
              await expect(offerLink).toBeVisible();
              const offerPath = await offerLink.getAttribute('href');
              await owner.goto(origin + offerPath);
              await expect(owner.getByText('Compra de ensayo', { exact: true })).toBeVisible();
              const deliveryDate = new Date(Date.now() + 172800000).toISOString().slice(0, 10);
              await owner.getByLabel('Precio total ofrecido (RD$)').fill('2300');
              await owner.getByLabel('Fecha de entrega', { exact: true }).fill(deliveryDate);
              await owner.getByRole('button', { name: 'Enviar cotización' }).click();
              await expect(owner.getByText('Precio ofrecido: RD$2,300.00')).toBeVisible();
              await offerLink.click();
              await expect(buyer.getByText('Precio ofrecido: RD$2,300.00')).toBeVisible();
              await expect(buyer.locator('time', { hasText: deliveryDate })).toBeVisible();
              report.checks.push(`${scenario.name}: solicitud de cotización y respuesta con precio y fecha desde las cuentas de comprador y productor`);

              await owner.goto(origin + '/productor/entregas');
              await owner.getByRole('button', { name: 'Añadir modalidad' }).click();
              const courier = owner.getByRole('group', { name: 'Entrega del productor' });
              await courier.getByLabel('Modalidad', { exact: true }).selectOption('courier');
              await owner.getByLabel('Zona de entrega').fill('Santiago');
              await owner.getByLabel('Tarifa (RD$)').fill('75');
              await owner.getByRole('button', { name: 'Guardar modalidades' }).click();
              await expect(owner.getByRole('main').getByRole('status').filter({
                hasText: 'Modalidades guardadas.',
              })).toBeVisible();

              await buyer.goto(origin + `/productos/${caja.id}`);
              await amount.fill('5');
              await addBoxes.click();
              await expect(buyer.getByText('Cantidad guardada en tu carrito.')).toBeVisible();
              await buyer.getByRole('link', { name: 'Ver carrito', exact: true }).click();
              await expect(buyer.getByText(/5 cajas · RD\$100.50/)).toBeVisible();
              await buyer.getByRole('button', { name: 'Revisar compra' }).click();
              await expect(buyer.getByText('5 cajas × RD$100.50')).toBeVisible();
              await expect(buyer.getByText('AgroConecta no realiza cargos. Coordina el pago con el productor.')).toBeVisible();
              const deliverySelect = buyer.getByLabel('Modalidad de entrega');
              const pickupId = await deliverySelect.inputValue();
              await deliverySelect.selectOption({ label: 'Mensajería · Santiago' });
              const summaryTotal = buyer.getByRole('complementary', { name: 'Resumen del pedido' }).locator('.purchase-total dd');
              const next = buyer.getByRole('button', { name: 'Continuar a confirmar' });
              await expect(summaryTotal).toHaveText('RD$577.50');
              await next.click();
              await expect(buyer.getByLabel('Provincia')).toBeFocused();
              await buyer.getByLabel('Provincia').selectOption('Santiago');
              await buyer.getByLabel('Municipio o sector').fill('Los Jardines');
              await buyer.getByLabel('Referencia').fill('Calle de ensayo 10');
              await buyer.getByLabel('Teléfono').fill('8095550123');
              await expect(buyer.getByLabel('Teléfono')).toHaveValue('809-555-0123');
              await next.click();
              await expect(buyer.getByRole('timer')).toBeVisible();
              await expect(buyer.getByText(/Los Jardines, Santiago.*809-555-0123/)).toBeVisible();
              await buyer.getByRole('button', { name: 'Cambiar entrega' }).click();
              await deliverySelect.selectOption(pickupId);
              await expect(summaryTotal).toHaveText('RD$502.50');
              await expect(buyer.getByLabel('Municipio o sector')).toHaveCount(0);
              report.checks.push(`${scenario.name}: el productor configura mensajería y el cliente comprueba tarifa, dirección obligatoria y cambio a retiro antes de pagar`);
              await next.click();
              await buyer.getByRole('button', { name: 'Reservar y confirmar pedido' }).click();
              await expect(
                buyer.getByRole('heading', { name: 'Pedido confirmado', exact: true }),
              ).toBeVisible();
              await buyer.getByRole('link', { name: 'Ver mi pedido' }).click();
              await expect(buyer.getByText('5 cajas · RD$502.50')).toBeVisible();
              await expect.poll(
                () => inbox.messages.some((message) => message.to.includes(buyerEmail) && message.subject.includes('Pedido registrado')) &&
                  inbox.messages.some((message) => message.to.includes(mail) && message.subject.includes('Nuevo pedido')),
                { timeout: 35000 },
              ).toBe(true);
              await owner.goto(origin + '/productor/pedidos');
              await expect(owner.getByText('5 cajas · RD$502.50')).toBeVisible();
              const orderId = new URL(buyer.url()).pathname.split('/').at(-1);
              await buyer.getByRole('link', { name: 'Escribir al productor', exact: true }).click();
              await buyer.getByRole('textbox', { name: 'Mensaje', exact: true }).fill('¿A qué hora retiro?');
              await buyer.getByRole('button', { name: 'Enviar mensaje' }).click();
              await expect(buyer.locator('.chat-thread li').getByText('¿A qué hora retiro?')).toBeVisible({ timeout: 15000 });
              await expect(buyer).toHaveURL(new RegExp('/cuenta/mensajes/' + orderId + '$'));
              const pending = await buyerContext.request.get(
                origin + `/api/v1/customer/orders/${orderId}`,
              );
              assert.equal((await pending.json()).data.status, 'PENDING');
              const producerOrder = owner.locator(`a[href="/productor/pedidos/${orderId}"]`);
              await expect(producerOrder).toHaveAccessibleName(/^Ver pedido de .+ del /);
              await producerOrder.click();
              await owner.getByRole('link', { name: 'Abrir conversación' }).click();
              await expect(owner).toHaveURL(new RegExp('/productor/mensajes/' + orderId + '$'));
              await expect(owner.getByText('¿A qué hora retiro?')).toBeVisible({ timeout: 15000 });
              await owner.getByRole('textbox', { name: 'Mensaje', exact: true }).fill('Sábado a las 9');
              const send = owner.getByRole('button', { name: 'Enviar mensaje' });
              await expect(send).toBeEnabled();
              await send.click();
              await expect(owner.getByRole('listitem').filter({ hasText: 'Sábado a las 9' })).toBeVisible();
              await expect(owner.getByRole('textbox', { name: 'Mensaje', exact: true })).toHaveValue('');
              await buyer.getByRole('button', { name: 'Actualizar mensajes' }).click();
              await expect(buyer.getByRole('listitem').filter({ hasText: 'Sábado a las 9' })).toBeVisible();
              await buyer.getByLabel('Adjuntar imagen (opcional)').setInputFiles({
                name: 'pedido.png', mimeType: 'image/png', buffer: png,
              });
              const imageSent = buyer.waitForResponse((response) =>
                response.request().method() === 'POST' &&
                new URL(response.url()).pathname === `/api/v1/customer/orders/${orderId}/messages`,
              );
              await buyer.getByRole('button', { name: 'Enviar mensaje' }).click();
              assert.ok((await imageSent).ok());
              await owner.getByRole('button', { name: 'Actualizar mensajes' }).click();
              const chatImage = owner.getByRole('img', { name: 'Imagen de Cliente de cajas' });
              await expect(chatImage).toBeVisible();
              await expect.poll(() => chatImage.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
              await owner.getByRole('link', { name: 'Volver a mensajes' }).click();
              const thread = owner.locator('article').filter({ hasText: 'Cliente de cajas' });
              await expect(thread.getByText('Nuevo', { exact: true })).toHaveCount(0);
              await buyer.getByRole('textbox', {name:'Mensaje', exact:true}).fill('Llego a las diez.');
              await buyer.getByRole('button', {name:'Enviar mensaje'}).click();
              await expect(buyer.locator('.chat-thread li').getByText('Llego a las diez.')).toBeVisible();
              await owner.getByRole('button', {name:'Actualizar',exact:true}).click();
              await expect(thread.getByText('Nuevo', {exact:true})).toBeVisible({timeout:12000});
              await thread.getByRole('link', {name: 'Abrir conversación con Cliente de cajas'}).click();
              await expect(owner.locator('.chat-thread li').getByText('Llego a las diez.')).toBeVisible();
              await buyer.getByRole('link', { name: /Notificaciones/ }).click();
              await expect(buyer.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible();
              const messageNotice = buyer.locator('li').filter({ has: buyer.getByRole('heading', { name: /^Mensaje de / }) });
              await messageNotice.getByRole('link', { name: /^Mensaje de / }).click();
              await expect(buyer).toHaveURL(new RegExp(`/cuenta/mensajes/${orderId}$`));
              const strangerContext = await browser.newContext();
              try {
                const strangerEmail = `${randomUUID()}@example.test`;
                assert.equal(
                  (
                    await strangerContext.request.post(origin + '/api/v1/auth/register', {
                      headers: { Origin: origin, 'Content-Type': 'application/json' },
                      data: {
                        role: 'client',
                        name: 'Cliente ajeno',
                        email: strangerEmail,
                        password,
                      },
                    })
                  ).status(),
                  201,
                );
                const strangerPage = await strangerContext.newPage();
                strangerPage.on('pageerror', (error) => errors.push(error.message));
                await login(strangerPage, strangerEmail);
                await strangerPage.goto(origin + `/cuenta/pedidos/${orderId}`);
                await expect(strangerPage.getByText('Pedido no disponible.')).toBeVisible();
                assert.equal(
                  (
                    await strangerContext.request.get(
                      origin + `/api/v1/customer/orders/${orderId}/messages`,
                    )
                  ).status(),
                  404,
                );
              } finally {
                await strangerContext.close();
              }
              await store.run(async (tx) => {
                const order = await tx.get('orders', orderId);
                tx.put('orders', { ...order, status: 'DELIVERED' });
              });
              await buyer.reload();
              await expect(
                buyer.getByText('El pedido está cerrado. Aquí puedes leer la conversación.'),
              ).toBeVisible();
              await expect(buyer.getByText('¿A qué hora retiro?')).toBeVisible();
              await expect(buyer.getByRole('textbox', { name: 'Mensaje', exact: true })).toHaveCount(0);
              await buyer.getByRole('link', { name: 'Ver pedido', exact: true }).click();
              await buyer.getByRole('button', { name: 'Confirmar recepción' }).click();
              const review = buyer.getByRole('region', { name: 'Reseña de Cajas B7', exact: true });
              await review.getByRole('radio', { name: '5 de 5 estrellas' }).check();
              await review.getByRole('button', { name: 'Excelente producto' }).click();
              await review.getByLabel('Tu comentario (opcional)').fill('Llegaron las cajas bien cuidadas.');
              await review.getByRole('button', { name: 'Publicar reseña' }).click();
              await expect(review.getByText('Reseña publicada.')).toBeVisible();
              await owner.getByRole('link', { name: 'Ver pedido', exact: true }).click();
              const reply = owner.getByRole('region', { name: 'Reseña de Cajas B7', exact: true });
              await reply.getByLabel('Respuesta del productor').fill('Gracias por comprar en la finca.');
              await reply.getByRole('button', { name: 'Publicar respuesta' }).click();
              await expect(reply.getByText('Respuesta publicada.')).toBeVisible();
              await owner.goto(origin + '/productor');
              await owner.getByLabel('Período de ventas').selectOption('year');
              await expect(owner.getByRole('heading', { name: 'Ventas', exact: true })).toBeVisible();
              await expect(owner.getByText('Modo demostración', { exact: true })).toHaveCount(0);
              await expect(owner.getByRole('list', { name: 'Ventas del período por fecha' })
                .getByRole('listitem', { name: /RD\$502\.50/ })).toBeVisible();
              await expect(owner.getByRole('listitem').filter({hasText: 'Cajas B7'})).toContainText('RD$502.50');
              await visitor.goto(origin + '/productos/' + caja.id);
              await expect(visitor.getByText('Gracias por comprar en la finca.')).toBeVisible();
              await visitor.setViewportSize({ width: 360, height: 800 });
              const menuTrigger = visitor.getByRole('button', { name: 'Abrir menú', exact: true });
              const openAccessibility = async () => {
                await menuTrigger.click();
                await visitor.getByRole('dialog', { name: 'Menú', exact: true })
                  .getByRole('button', { name: 'Accesibilidad', exact: true }).click();
              };
              await openAccessibility();
              await visitor.getByRole('radio', {name:'200%'}).check();
              await expect.poll(() => visitor.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
              await visitor.reload();
              await expect.poll(() => visitor.evaluate(() => document.documentElement.dataset.textSize)).toBe('200');
              await openAccessibility();
              await visitor.getByRole('radio', {name:'100%'}).check();
              await visitor.keyboard.press('Escape');
              await expect(visitor.getByRole('button', { name: 'Accesibilidad', exact: true })).toBeFocused();
              await visitor.keyboard.press('Escape');
              await expect(menuTrigger).toBeFocused();
              const buyerSession = await buyerContext.request.get(origin + '/api/v1/auth/me');
              const closed = await buyerContext.request.post(
                origin + `/api/v1/customer/orders/${orderId}/messages`,
                {
                  headers: {
                    Origin: origin,
                    'X-CSRF-Token': (await buyerSession.json()).meta.csrfToken,
                  },
                  data: { text: 'Tarde' },
                },
              );
              assert.equal(closed.status(), 409);
            } finally {
              await buyerContext.close();
            }
            report.checks.push(
              `${scenario.name}: pedido de 5 cajas con chat compartido; un ajeno no entra y el pedido entregado conserva el hilo`,
            );
            await owner.goto(origin + '/productor/productos');
            const ownCard = owner.locator('article', {
              has: owner.getByRole('heading', { name: 'Cajas B7', exact: true }),
            });
            await expect(ownCard.getByText('Público', { exact: true })).toBeVisible();
            const stock = ownCard.getByRole('textbox', { name: 'Cantidad disponible de Cajas B7', exact: true });
            await stock.fill('1.5');
            await ownCard
              .getByRole('button', { name: 'Actualizar cantidad disponible de Cajas B7', exact: true })
              .click();
            await expect(ownCard.getByRole('alert')).toContainText(/presentaciones completas/);
            await expect(stock).toHaveValue('1.5');
            await stock.fill('0');
            await ownCard
              .getByRole('button', { name: 'Actualizar cantidad disponible de Cajas B7', exact: true })
              .click();
            await expect(ownCard.getByText('Agotado', { exact: true })).toBeVisible();
            await expect(stock).toHaveValue('0');
            await stock.fill('2');
            await ownCard.getByRole('button', { name: 'Actualizar cantidad disponible de Cajas B7', exact: true }).click();
            await expect(stock).toHaveValue('2');
            await visitor.goto(origin + `/productos/${caja.id}`);
            await expect(visitor.getByLabel('Cantidad en cajas')).toBeDisabled();
            await expect(visitor.getByText('Mínimo: 5 cajas. Disponibles: 2 cajas.')).toBeVisible();
            await expect(visitor.getByText('De 5 a 2 cajas.')).toHaveCount(0);
            if (process.env.AGRO_UI_CAPTURE_DIR) {
              await mkdir(process.env.AGRO_UI_CAPTURE_DIR, { recursive: true });
              await visitor.getByLabel('Cantidad en cajas').scrollIntoViewIfNeeded();
              await visitor.screenshot({ path: join(process.env.AGRO_UI_CAPTURE_DIR, 'cantidad-y-minimo.png') });
            }
            await ownCard.getByLabel('Acciones de Cajas B7').click();
            await ownCard.getByRole('button', { name: 'Ocultar Cajas B7' }).click();
            await owner.getByRole('dialog').getByRole('button', { name: 'Ocultar producto', exact: true }).click();
            await expect(
              owner.getByRole('status').filter({ hasText: /salió del mercado/ }),
            ).toBeVisible();
            await expect(ownCard.getByText('Privado', { exact: true })).toBeVisible();
            await expect(ownCard.getByRole('button', { name: 'Ocultar Cajas B7' })).toHaveCount(0);
            await expect(visitor.getByRole('heading', { name: 'Producto no disponible' })).toBeVisible();
            await visitor.goto(origin + '/productos');
            await expect(visitor.getByRole('heading', { name: 'Cajas B7', exact: true })).toHaveCount(0);
            await expect(visitor.getByRole('heading', { name: 'Mangos B7', exact: true })).toBeVisible();
            await ownCard.getByRole('button', { name: 'Mostrar Cajas B7' }).click();
            await expect(ownCard.getByRole('button', { name: 'Ocultar Cajas B7' })).toBeVisible();
            await ownCard.getByRole('button', { name: 'Editar producto' }).click();
            const drawer = owner.getByRole('dialog', { name: 'Editar producto' });
            await drawer.getByLabel('Mínimo para pedir').fill('1');
            await drawer.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(drawer.getByRole('status')).toContainText('Producto guardado');
            await drawer.getByRole('button', { name: 'Cerrar', exact: true }).click();
            await visitor.goto(origin + `/productos/${caja.id}`);
            await expect(visitor.getByLabel('Cantidad en cajas')).toBeEnabled();
            await visitor.getByLabel('Cantidad en cajas').fill('2');
            await expect(visitor.getByLabel('Cantidad en cajas')).toHaveValue('2');
            const rivalContext = await browser.newContext();
            try {
              const rivalEmail = `${randomUUID()}@example.test`;
              const rivalRegistered = await rivalContext.request.post(origin + '/api/v1/auth/register', {
                headers: { Origin: origin, 'Content-Type': 'application/json' },
                data: {
                  role: 'producer',
                  name: 'Otro productor',
                  email: rivalEmail,
                  password,
                  producer: { businessName: 'Finca ajena', location: 'Azua' },
                },
              });
              assert.equal(rivalRegistered.status(), 201);
              const rivalPage = await rivalContext.newPage();
              rivalPage.on('pageerror', (error) => errors.push(error.message));
              await login(rivalPage, rivalEmail);
              await rivalPage.goto(origin + `/productor/productos/${caja.id}/editar`);
              await expect(rivalPage.getByText('No pudimos cargar los datos')).toBeVisible();
              await rivalPage.goto(origin + '/productor/productos');
              await expect(rivalPage.getByRole('heading', { name: 'Cajas B7' })).toHaveCount(0);
              const rivalSession = await rivalContext.request.get(origin + '/api/v1/auth/me');
              const rivalEdit = await rivalContext.request.patch(
                origin + `/api/v1/producer/products/${caja.id}`,
                {
                  headers: {
                    Origin: origin,
                    'X-CSRF-Token': (await rivalSession.json()).meta.csrfToken,
                  },
                  data: { version: 1, stock: '1' },
                },
              );
              assert.equal(rivalEdit.status(), 404);
            } finally {
              await rivalContext.close();
            }
            report.checks.push(
              `${scenario.name}: disponibilidad bajo el mínimo, ocultación y reactivación desde el panel; otro productor no edita`,
            );
            await owner.goto(origin + '/productor');
            await owner.getByRole('link', { name: 'Publicar producto', exact: true }).click();
            await expect(owner.getByText(/catálogo público/)).toBeVisible();
            await owner.getByLabel('Nombre', { exact: true }).fill('Guineos T035');
            await owner.getByLabel('Descripción', { exact: true }).fill('Cosecha aprobada');
            await owner.getByLabel('Precio RD$ por presentación').fill('80.00');
            await owner.getByLabel('Cantidad disponible').fill('4');
            await owner.getByLabel('Mínimo para pedir').fill('1');
            await owner.getByLabel('Categoría', { exact: true }).selectOption('frutas');
            await owner.getByLabel('Presentación', { exact: true }).selectOption('docena');
            await owner
              .getByLabel('Imágenes (una a cinco)')
              .setInputFiles({ name: 'guineo.png', mimeType: 'image/png', buffer: png });
            await expect(owner.getByRole('button', { name: 'Quitar imagen 1' })).toBeVisible();
            await owner.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(
              owner.getByRole('status').filter({ hasText: /habilitado para su catálogo/ }),
            ).toBeVisible();
            const approvedProducts = await producerContext.request.get(
              origin + '/api/v1/producer/products',
            );
            const guineo = (await approvedProducts.json()).data.find(
              (item) => item.name === 'Guineos T035',
            );
            assert.ok(guineo);
            await visitor.goto(origin + `/productos/${guineo.id}`);
            await expect(visitor.getByRole('heading', { name: 'Guineos T035' })).toBeVisible();
            const producerSession = await producerContext.request.get(origin + '/api/v1/auth/me');
            const csrfToken = (await producerSession.json()).meta.csrfToken;
            const listed = await (
              await producerContext.request.get(origin + '/api/v1/producer/products')
            ).json();
            const currentGuineo = listed.data.find((item) => item.id === guineo.id);
            const currentCaja = listed.data.find((item) => item.id === caja.id);
            const removed = await producerContext.request.delete(
              origin + `/api/v1/producer/products/${guineo.id}`,
              {
                headers: { Origin: origin, 'X-CSRF-Token': csrfToken },
                data: { version: currentGuineo.version },
              },
            );
            assert.equal(removed.status(), 204);
            const removedCaja = await producerContext.request.delete(
              origin + `/api/v1/producer/products/${caja.id}`,
              {
                headers: { Origin: origin, 'X-CSRF-Token': csrfToken },
                data: { version: currentCaja.version },
              },
            );
            assert.equal(removedCaja.status(), 204);
            await visitor.reload();
            await expect(
              visitor.getByRole('heading', { name: 'Producto no disponible' }),
            ).toBeVisible();
            report.checks.push(
              `${scenario.name}: alta aprobada con foto queda visible en el catálogo público`,
            );
            await shoppingJourney({
              browser,
              owner,
              visitor,
              product,
              producerId,
              business,
              label: scenario.name,
            });
            await visitor.goto(origin + `/productores/${producerId}`);
            await expect(visitor.getByRole('heading', { name: 'Mangos B7' })).toBeVisible();
            await audit(visitor, `${scenario.name}: catálogo`);
            await responsive(visitor, `${scenario.name}: catálogo`);
            await visitor.getByRole('link', { name: /Mangos B7/ }).click();
            await expect(visitor.getByRole('heading', { name: 'Mangos B7' })).toBeVisible();
            await visitor.getByLabel('Cantidad en Libra').fill('1.5');
            await audit(visitor, `${scenario.name}: detalle`);
            await responsive(visitor, `${scenario.name}: detalle`);
            const session = await producerContext.request.get(origin + '/api/v1/auth/me');
            const csrf = (await session.json()).meta.csrfToken;
            const update = await producerContext.request.patch(
              origin + `/api/v1/producer/products/${product.id}`,
              {
                headers: { Origin: origin, 'X-CSRF-Token': csrf },
                data: { version: 1, stock: '0' },
              },
            );
            assert.equal(update.status(), 200);
            await expect(
              visitor.getByText('Este producto está agotado.', { exact: true }),
            ).toBeVisible();
            await expect(visitor.getByLabel('Cantidad en Libra')).toHaveValue('1.5');
            report.checks.push(
              `${scenario.name}: alta UI → perfil → producto privado → aprobación UI → catálogo/detalle → sondeo stock cero`,
            );
            // Two real editors, first commits; second keeps its values and explains conflict.
            const second = await producerContext.newPage();
            await owner.goto(origin + `/productor/productos/${product.id}/editar`);
            await second.goto(origin + `/productor/productos/${product.id}/editar`);
            await owner.getByLabel('Cantidad disponible').fill('2');
            await second.getByLabel('Cantidad disponible').fill('3');
            await owner.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(owner.getByRole('status').filter({ hasText: /guardado/i })).toBeVisible();
            await second.getByRole('button', { name: 'Guardar producto', exact: true }).click();
            await expect(second.getByRole('main').getByRole('alert')).toContainText(
              /cambi[oó]|versi[oó]n/i,
            );
            await expect(
              second
                .getByRole('button', { name: 'Guardar producto', exact: true })
                .locator('.pixel-icon'),
            ).toHaveAttribute('data-state', 'error');
            await expect(second.getByLabel('Cantidad disponible')).toHaveValue('3');
            await second.close();
            await review.getByRole('button', { name: 'Suspender productor', exact: true }).click();
            await review.getByLabel('Motivo para suspender').fill('Ensayo de suspensión');
            await review.getByRole('button', { name: 'Confirmar suspensión', exact: true }).click();
            await expect(
              admin.getByRole('status').filter({ hasText: 'Estado actualizado y registrado.' }),
            ).toBeVisible();
            await expect(
              visitor.getByRole('heading', { name: 'Producto no disponible' }),
            ).toBeVisible();
            await owner.goto(origin + '/productor');
            await expect(owner.getByRole('link', { name: 'Publicar producto' })).toHaveCount(0);
            await expect(owner.getByText(/El estado de tu cuenta es Suspendido/)).toBeVisible();
            await owner.goto(origin + '/productor/productos/nuevo');
            await expect(owner.getByText(/No puedes añadir ni editar mercancía/)).toBeVisible();
            await expect(owner.getByRole('button', { name: 'Guardar producto', exact: true })).toHaveCount(
              0,
            );
            const rejectedContext = await browser.newContext();
            const rejectedEmail = `${randomUUID()}@example.test`;
            const registered = await rejectedContext.request.post(origin + '/api/v1/auth/register', {
              headers: { Origin: origin, 'Content-Type': 'application/json' },
              data: {
                role: 'producer',
                name: 'Productor rechazado',
                email: rejectedEmail,
                password,
                producer: { businessName: 'Finca rechazada', location: 'La Vega' },
              },
            });
            assert.equal(registered.status(), 201);
            const rejectedLogin = await rejectedContext.request.post(origin + '/api/v1/auth/login', {
              headers: { Origin: origin, 'Content-Type': 'application/json' },
              data: { email: rejectedEmail, password },
            });
            assert.equal(rejectedLogin.status(), 200);
            const rejectedProfile = await rejectedContext.request.get(
              origin + '/api/v1/producer/profile',
            );
            const rejectedBody = await rejectedProfile.json();
            const adminSession = await adminContext.request.get(origin + '/api/v1/auth/me');
            const rejection = await adminContext.request.patch(
              origin + `/api/v1/admin/producers/${rejectedBody.data.id}/status`,
              {
                headers: {
                  Origin: origin,
                  'X-CSRF-Token': (await adminSession.json()).meta.csrfToken,
                },
                data: {
                  version: rejectedBody.data.version,
                  status: 'rejected',
                  reason: 'Ensayo de rechazo',
                },
              },
            );
            assert.equal(rejection.status(), 200);
            await expect.poll(() => inbox.messages.some(message => message.to.includes(rejectedEmail) && message.subject.includes('fue rechazada')), { timeout: 35000 }).toBe(true);
            await expect.poll(() => inbox.messages.some(message => message.to.includes(mail) && message.subject.includes('fue aprobada')), { timeout: 35000 }).toBe(true);
            const rejectedPage = await rejectedContext.newPage();
            await rejectedPage.goto(origin + '/productor');
            await expect(rejectedPage.getByText(/El estado de tu cuenta es Rechazado/)).toBeVisible();
            await rejectedPage.goto(origin + '/productor/productos/nuevo');
            await expect(
              rejectedPage.getByText(/No puedes añadir ni editar mercancía/),
            ).toBeVisible();
            await rejectedContext.close();
            report.checks.push(
              `${scenario.name}: suspensión y rechazo explican la restricción y ocultan el alta`,
            );
            const forbidden = await producerContext.request.get(origin + '/api/v1/admin/users');
            assert.equal(forbidden.status(), 403);
            report.checks.push(
              `${scenario.name}: conflicto conserva edición; suspensión retira detalle; rol productor no accede a admin`,
            );
            // Local SMTP and browser reset: test credentials only, never real users/provider.
            await owner.goto(origin + '/recuperar-contrasena');
            await owner.getByLabel('Correo electrónico').fill(mail);
            await owner.getByRole('button', { name: 'Solicitar enlace' }).click();
            await expect(owner.getByRole('main').getByRole('status').filter({
              hasText: 'Si la cuenta puede recuperarse',
            })).toBeVisible();
            const forReset = (message) => message.to.includes(mail) && message.subject.includes('Restablece tu contraseña');
            for (let i = 0; i < 100 && !inbox.messages.some(forReset); i++)
              await sleep(50);
            const message = inbox.messages.find(forReset);
            assert.ok(message);
            const resetUrl = message.text.match(/http:\/\/[^\s]+#token=[a-f0-9]{64}/)?.[0];
            assert.ok(resetUrl);
            await owner.goto(resetUrl);
            const replacement = `Nueva ${randomBytes(18).toString('hex')}`;
            await owner.locator('input[name="password"]').fill(replacement);
            await owner.getByLabel('Repite la nueva contraseña').fill(replacement);
            await owner.getByRole('button', { name: 'Guardar nueva contraseña' }).click();
            await expect(owner.getByRole('heading', { name: 'Contraseña actualizada', exact: true })).toBeVisible();
            await login(owner, mail, replacement);
            await owner.goto(origin + '/iniciar-sesion');
            await owner
              .getByRole('button', { name: 'Cerrar sesión' })
              .count()
              .then(async (count) => {
                if (count) await owner.getByRole('button', { name: 'Cerrar sesión' }).click();
              });
            await publicContext.clearCookies();
            await visitor.goto(origin + '/productor/productos/nuevo');
            await expect(
              visitor.getByRole('heading', { name: 'Inicia sesión para continuar' }),
            ).toBeVisible();
            await visitor.goto(origin + '/iniciar-sesion');
            await visitor.keyboard.press('Tab');
            await expect(visitor.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
            await visitor.keyboard.press('Enter');
            await expect
              .poll(() => visitor.evaluate(() => document.activeElement?.id))
              .toBe('contenido');
            await visitor.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
            const loginEmail = visitor.getByLabel('Correo electrónico', { exact: true });
            await expect(loginEmail).toBeFocused();
            await expect(loginEmail).toHaveAttribute('aria-invalid', 'true');
            await expect(loginEmail).toHaveAccessibleDescription('Escribe un correo electrónico válido.');
            await expect(visitor.getByLabel('Contraseña', { exact: true })).toHaveAccessibleDescription('Escribe tu contraseña.');
            await audit(visitor, `${scenario.name}: errores de acceso`);
            await visitor.goto(origin + '/registro');
            const clientEmail = `${randomUUID()}@example.test`;
            await visitor.getByRole('button', { name: /^Cliente/ }).click();
            await completeRegistration(visitor, 'Cliente', {
              name: 'Cliente de ensayo',
              email: clientEmail,
              password,
            });
            await expect(
              visitor.getByRole('heading', { name: 'Tu cuenta está creada' }),
            ).toBeVisible();
            await login(visitor, clientEmail);
            await visitor.goto(origin + '/productor/productos/nuevo');
            await expect(
              visitor.getByRole('heading', { name: 'Acceso restringido' }),
            ).toBeVisible();
            await visitor.goto(origin + '/admin/usuarios');
            await expect(
              visitor.getByRole('heading', { name: 'Acceso restringido' }),
            ).toBeVisible();
            assert.equal(
              (await publicContext.request.get(origin + '/api/v1/admin/users')).status(),
              403,
            );
            assert.deepEqual(errors, [], 'Sin errores JS');
            result.outcome = 'passed';
            report.checks.push(
              `${scenario.name}: recuperación SMTP RAM/UI, reingreso, teclado y validación enfocada`,
            );
          } finally {
            await browser.close();
          }
        });
    } finally {
      child.kill();
      await inbox.close();
      await store.onApplicationShutdown();
      await mkdir('.cru/evidence', { recursive: true });
      await writeFile(
        process.env.AGRO_INTEGRATION_REPORT ?? '.cru/evidence/t023-integracion.json',
        JSON.stringify(report, null, 2) + '\n',
      );
    }
  },
);
