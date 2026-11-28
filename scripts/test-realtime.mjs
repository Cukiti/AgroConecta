import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { withIsolatedPostgres, freePort, projectRoot } from './testing/postgres.mjs';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');
const { PrismaService } = require('../apps/api/dist/prisma.service.js');
const { ProductsService } = require('../apps/api/dist/products/products.service.js');
const { provisionAdmin } = require('../apps/api/dist/auth/provision-admin.js');
const { syncInitialCatalog } = require('../apps/api/dist/products/initial-catalog.js');
const sharp = require('sharp');
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

test(
  'B6: DOM real en Edge sin interfaz, HTTP/PostgreSQL aislados y diez cambios AX-02',
  { timeout: 180000 },
  async (t) => {
    await withIsolatedPostgres(async ({ url, sandbox }) => {
      const origin = `http://127.0.0.1:${await freePort()}`;
      const keys = ['DATABASE_URL', 'WEB_ORIGIN', 'AUTH_CSRF_SECRET', 'MEDIA_DIRECTORY'];
      const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
      Object.assign(process.env, {
        DATABASE_URL: url,
        WEB_ORIGIN: origin,
        AUTH_CSRF_SECRET: randomBytes(32).toString('hex'),
        MEDIA_DIRECTORY: join(sandbox, 'media'),
      });
      const app = await NestFactory.create(AppModule, { logger: false, bodyParser: false });
      configureHttp(app);
      const commits = new Map();
      const products = app.get(ProductsService);
      const update = products.update.bind(products);
      products.update = async (...args) => {
        const result = await update(...args);
        commits.set(`${result.data.id}:${result.data.version}`, Date.now());
        return result;
      };
      await app.listen(0, '127.0.0.1');
      const api = await app.getUrl();
      const db = app.get(PrismaService);
      let web, browser;
      let webOutput = '';
      const measurements = [];
      const request = (path, { body, method, cookie, csrf } = {}) =>
        fetch(api + '/api/v1' + path, {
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
        const data = await r.json();
        return { cookie: r.headers.getSetCookie()[0].split(';')[0], csrf: data.meta.csrfToken };
      }
      let writer, admin, viewer, product, producerId;
      let failPublic = false,
        slowPublic = false;
      const publicCounts = { catalog: 0, detail: 0 };
      async function context() {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        await context.addCookies([
          {
            name: 'agroconecta_session',
            value: viewer.cookie.split('=')[1],
            domain: '127.0.0.1',
            path: '/api/v1',
            httpOnly: true,
            sameSite: 'Lax',
          },
        ]);
        // Forward the built app's configured API origin to this run's ephemeral real API.
        // Responses and CORS headers come unchanged from Nest; no invented product data.
        await context.route('**/api/v1/**', async (route) => {
          const target = new URL(route.request().url());
          const isPublic = /^\/api\/v1\/(?:products\/|producers(?:\/|$))/.test(target.pathname);
          if (target.pathname === `/api/v1/products/${product.id}`) publicCounts.detail++;
          if (target.pathname === `/api/v1/producers/${producerId}/products`)
            publicCounts.catalog++;
          try {
            if (failPublic && isPublic) return await route.abort('failed');
            if (slowPublic && isPublic) await pause(3500);
            const response = await route.fetch({
              url: api + target.pathname + target.search,
              timeout: 10000,
            });
            await route.fulfill({ response });
          } catch {
            try {
              await route.abort('failed');
            } catch {
              /* closed or aborted page */
            }
          }
        });
        return context;
      }
      async function stock(page, value, kind) {
        const handle = await page.waitForFunction(
          ({ id, value, kind }) => {
            const element =
              kind === 'catalog'
                ? document.querySelector(`[data-product-id="${id}"]`)
                : document.querySelector('[data-testid="product-stock"]');
            const text = element?.textContent ?? '';
            const stockLabel = value === '0' ? 'Agotado'
              : kind === 'detail' ? `Disponible: ${value} `
              : Number(value) <= 5 ? 'Pocas unidades' : 'Disponible';
            if (
              element?.getAttribute('data-stock') === value &&
              text.includes(stockLabel)
            )
              return Date.now();
            return false;
          },
          { id: product.id, value, kind },
          { timeout: 5000, polling: 20 },
        );
        const time = await handle.jsonValue();
        await handle.dispose();
        return time;
      }
      async function setStock(value) {
        const r = await request(`/producer/products/${product.id}`, {
          ...writer,
          method: 'PATCH',
          body: { version: product.version, stock: value },
        });
        assert.equal(r.status, 200);
        product = (await r.json()).data;
        return commits.get(`${product.id}:${product.version}`);
      }
      try {
        await syncInitialCatalog(db);
        await provisionAdmin(db, { name: 'Admin fixture', email: 'admin@example.test', password });
        for (const [email, role] of [
          ['writer@example.test', 'producer'],
          ['viewer@example.test', 'client'],
        ])
          assert.equal(
            (
              await request('/auth/register', {
                body: {
                  name: 'Usuario de ensayo',
                  email,
                  password,
                  role,
                  ...(role === 'producer'
                    ? { producer: { businessName: 'Finca AX-02', location: 'Zona de ensayo' } }
                    : {}),
                },
              })
            ).status,
            201,
          );
        writer = await login('writer@example.test');
        viewer = await login('viewer@example.test');
        admin = await login('admin@example.test');
        const profile = (await (await request('/producer/profile', writer)).json()).data;
        producerId = profile.id;
        assert.equal(
          (
            await request(`/admin/producers/${producerId}/status`, {
              ...admin,
              method: 'PATCH',
              body: { version: profile.version, status: 'approved' },
            })
          ).status,
          200,
        );
        const bytes = await sharp({
          create: { width: 12, height: 10, channels: 3, background: 'green' },
        })
          .png()
          .toBuffer();
        const form = new FormData();
        form.set('purpose', 'product');
        form.set('file', new Blob([bytes], { type: 'image/png' }), 'test.png');
        const uploaded = await fetch(api + '/api/v1/producer/media', {
          method: 'POST',
          headers: { Origin: origin, Cookie: writer.cookie, 'X-CSRF-Token': writer.csrf },
          body: form,
        });
        assert.equal(uploaded.status, 201);
        const image = (await uploaded.json()).data.id;
        const created = await request('/producer/products', {
          ...writer,
          body: {
            name: 'Producto AX-02',
            description: 'Producto para ensayo local',
            price: '45.50',
            stock: '10',
            currency: 'DOP',
            unitCode: 'libra',
            categoryCode: 'frutas',
            imageAssetIds: [image],
          },
        });
        assert.equal(created.status, 201);
        product = (await created.json()).data;
        web = spawn(
          process.execPath,
          [
            resolve(projectRoot, 'node_modules/next/dist/bin/next'),
            'start',
            '--hostname',
            '127.0.0.1',
            '--port',
            new URL(origin).port,
          ],
          {
            cwd: resolve(projectRoot, 'apps/web'),
            windowsHide: true,
            stdio: ['ignore', 'pipe', 'pipe'],
            env: { ...process.env, NODE_ENV: 'production' },
          },
        );
        web.stdout.on('data', (data) => {
          webOutput += data;
        });
        web.stderr.on('data', (data) => {
          webOutput += data;
        });
        for (let i = 0; i < 100; i++) {
          try {
            if ((await fetch(origin + '/productores')).ok) break;
          } catch {}
          if (web.exitCode !== null) throw new Error('Next test server failed to start');
          await pause(100);
          if (i === 99) throw new Error('Next test server timeout');
        }
        browser = await chromium.launch({
          channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge',
          headless: true,
        });
        const catalogContext = await context(),
          detailContext = await context();
        const catalog = await catalogContext.newPage(),
          detail = await detailContext.newPage();
        await Promise.all([
          catalog.goto(`${origin}/productores/${producerId}`),
          detail.goto(`${origin}/productos/${product.id}`),
        ]);
        await Promise.all([stock(catalog, '10', 'catalog'), stock(detail, '10', 'detail')]);
        await detail.getByRole('button', { name: /^Menú de mi cuenta/ }).waitFor();
        await detail.locator('#quantity').fill('5.125');
        await pause(300);
        const states = await Promise.all([
          catalog.evaluate(() => document.visibilityState),
          detail.evaluate(() => document.visibilityState),
        ]);
        assert.deepEqual(states, ['visible', 'visible']);
        const clockBefore = Date.now();
        const browserNow = await detail.evaluate(() => Date.now());
        const clockAfter = Date.now();
        assert.ok(browserNow >= clockBefore - 5 && browserNow <= clockAfter + 5);
        const sessionBefore = await db.session.findUnique({
          where: {
            tokenHash: require('node:crypto')
              .createHash('sha256')
              .update(viewer.cookie.split('=')[1])
              .digest('hex'),
          },
          select: { lastUserActivityAt: true, absoluteExpiresAt: true },
        });
        await t.test(
          'AX-02: diez cambios confirmados, catálogo y detalle actualizan en <=5 s sin recarga',
          async () => {
            for (const value of ['9', '8', '7', '6', '5', '4', '3', '2', '1', '0']) {
              const committedAt = await setStock(value);
              assert.ok(Number.isFinite(committedAt));
              const [catalogAt, detailAt] = await Promise.all([
                stock(catalog, value, 'catalog'),
                stock(detail, value, 'detail'),
              ]);
              const sample = {
                stock: value,
                committedAt,
                catalogAt,
                detailAt,
                catalogMs: catalogAt - committedAt,
                detailMs: detailAt - committedAt,
              };
              measurements.push(sample);
              assert.ok(sample.catalogMs >= 0 && sample.catalogMs <= 5000);
              assert.ok(sample.detailMs >= 0 && sample.detailMs <= 5000);
              assert.equal(await detail.locator('#quantity').inputValue(), '5.125');
              if (value === '5')
                assert.match(
                  await detail.locator('#quantity-status').textContent(),
                  /supera el inventario/,
                );
            }
            assert.equal(await detail.locator('#quantity').isDisabled(), true);
          },
        );
        await t.test(
          'sondeo autenticado de vistas públicas no renueva actividad ni vencimientos',
          async () => {
            const sessionAfter = await db.session.findUnique({
              where: {
                tokenHash: require('node:crypto')
                  .createHash('sha256')
                  .update(viewer.cookie.split('=')[1])
                  .digest('hex'),
              },
              select: { lastUserActivityAt: true, absoluteExpiresAt: true },
            });
            assert.deepEqual(sessionAfter, sessionBefore);
          },
        );
        await t.test(
          'desconexión/reconexión conserva selección, avisa y revalida inmediatamente',
          async () => {
            await detailContext.setOffline(true);
            await detail.getByText('Sin conexión.', { exact: false }).waitFor({ timeout: 5000 });
            assert.equal(await detail.locator('#quantity').isDisabled(), true);
            await setStock('10');
            await detailContext.setOffline(false);
            await stock(detail, '10', 'detail');
            assert.equal(await detail.locator('#quantity').inputValue(), '5.125');
            assert.equal(await detail.locator('#quantity').isDisabled(), false);
          },
        );
        await t.test(
          'pestaña oculta pausa y foco exige revalidar antes de usar stock previo',
          async () => {
            // Explicit lifecycle simulation in the real DOM; not a visual/background-throttling claim.
            await detail.evaluate(() => {
              Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                value: 'hidden',
              });
              document.dispatchEvent(new Event('visibilitychange'));
            });
            await detail.getByText('Actualización en pausa.', { exact: false }).waitFor();
            const before = publicCounts.detail;
            await pause(2300);
            assert.equal(publicCounts.detail, before);
            await setStock('4');
            await detail.evaluate(() => {
              Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                value: 'visible',
              });
              document.dispatchEvent(new Event('visibilitychange'));
              window.dispatchEvent(new Event('focus'));
            });
            await stock(detail, '4', 'detail');
            assert.equal(await detail.locator('#quantity').inputValue(), '5.125');
            assert.match(
              await detail.locator('#quantity-status').textContent(),
              /supera el inventario/,
            );
          },
        );
        await t.test(
          'red lenta y fallo mantienen datos marcados desactualizados; no hay éxito falso',
          async () => {
            failPublic = true;
            await detail
              .getByText('No pudimos actualizar la información.', { exact: false })
              .waitFor({ timeout: 5000 });
            assert.equal(await detail.locator('#quantity').isDisabled(), true);
            assert.equal(await detail.locator('#quantity').inputValue(), '5.125');
            failPublic = false;
            slowPublic = true;
            await detail.getByRole('button', { name: 'Actualizar disponibilidad' }).click();
            await detail
              .getByText('No pudimos actualizar la información.', { exact: false })
              .waitFor({ timeout: 5000 });
            slowPublic = false;
            await stock(detail, '4', 'detail');
            await detail.waitForFunction(
              () => {
                const input = document.querySelector('#quantity');
                return input && !input.disabled;
              },
              {},
              { timeout: 6000 },
            );
          },
        );
        await t.test(
          'ocultación retira detalle y catálogo abiertos y revoca media directa',
          async () => {
            const r = await request(`/admin/products/${product.id}/visibility`, {
              ...admin,
              method: 'PATCH',
              body: { version: product.version, hidden: true, reason: 'Ensayo de moderación' },
            });
            assert.equal(r.status, 200);
            product = (await r.json()).data;
            await Promise.all([
              detail
                .getByRole('heading', { name: 'Producto no disponible' })
                .waitFor({ timeout: 5000 }),
              catalog
                .locator(`[data-product-id="${product.id}"]`)
                .waitFor({ state: 'detached', timeout: 5000 }),
            ]);
            assert.equal((await request(`/media/${image}`)).status, 404);
          },
        );
        await t.test('suspensión retira el perfil público abierto automáticamente', async () => {
          const p = (await (await request('/producer/profile', writer)).json()).data;
          assert.equal(
            (
              await request(`/admin/producers/${producerId}/status`, {
                ...admin,
                method: 'PATCH',
                body: { version: p.version, status: 'suspended', reason: 'Ensayo de suspensión' },
              })
            ).status,
            200,
          );
          await catalog
            .getByRole('heading', { name: 'Productor no disponible' })
            .waitFor({ timeout: 5000 });
        });
        const maxCatalogMs = Math.max(...measurements.map((row) => row.catalogMs)),
          maxDetailMs = Math.max(...measurements.map((row) => row.detailMs));
        const evidence = {
          date: new Date().toISOString(),
          timezone: 'America/Santo_Domingo',
          browser: browser.version(),
          channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge',
          headless: true,
          viewport: { width: 1280, height: 900 },
          environment:
            'Windows localhost; Next production build; API Nest/PostgreSQL reales aislados; un productor/producto; sin red externa ni limitación artificial en diez muestras; API redirigida al puerto efímero mediante route.fetch sin alterar respuestas',
          pollMs: 2000,
          timeoutMs: 2500,
          clock: {
            source:
              'Date.now en el mismo host, servidor al retornar transacción y DOM al observar texto/atributo',
            roundTripBracketMs: clockAfter - clockBefore,
          },
          maxCatalogMs,
          maxDetailMs,
          measurements,
          limitations: [
            'No revisión visual ni compatibilidad multi-navegador',
            'Pausa de visibilidad simulada por evento/propiedad DOM; no prueba de throttling de SO',
            'Medición local no acredita producción o redes arbitrarias',
          ],
        };
        const evidenceDir = resolve(projectRoot, process.env.AGRO_REALTIME_EVIDENCE_DIR ?? '.cru/evidence');
        await mkdir(evidenceDir, { recursive: true });
        await writeFile(
          join(evidenceDir, 'b6-realtime.json'),
          JSON.stringify(evidence, null, 2) + '\n',
        );
        await writeFile(
          join(evidenceDir, 'b6-realtime.md'),
          `# AX-02 · ensayo local B6\n\nFecha UTC: ${evidence.date}. ${evidence.browser}, Edge sin interfaz, 1280×900. Sondeo 2000 ms, timeout 2500 ms. Un productor y un producto; Next compilado/API/PostgreSQL de prueba local. Dos sesiones: productor por HTTP y cliente en catálogo/detalle DOM. Puerto API efímero mediante proxy de prueba route.fetch, respuestas reales sin alterar. Reloj común Date.now, bracket ${evidence.clock.roundTripBracketMs} ms.\n\n| Stock | Catálogo ms | Detalle ms | <=5000 ambos |\n| --- | ---: | ---: | --- |\n${measurements.map((row) => `| ${row.stock} | ${row.catalogMs} | ${row.detailMs} | Sí |`).join('\n')}\n\nMáximo catálogo ${maxCatalogMs} ms; detalle ${maxDetailMs} ms. Sin recarga ni interacción durante muestras. Comprobación de texto y atributo del DOM; no captura/revisión visual. Incluye cero y selección conservada. Pruebas adicionales: sesión sin renovación, offline/reconexión, visibilidad simulada/foco, error/timeout, ocultación/suspensión y acceso directo a media. El ensayo no acredita producción, redes arbitrarias, navegadores distintos ni throttling real de pestañas.\n`,
        );
        console.log(
          `AX-02: 10 cambios; máximo catálogo ${maxCatalogMs} ms; detalle ${maxDetailMs} ms.`,
        );
      } finally {
        if (browser) await browser.close();
        if (web && web.exitCode === null) {
          const closed = once(web, 'exit');
          web.kill();
          await closed;
        }
        await app.close();
        for (const [key, value] of Object.entries(previous)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
        void webOutput;
      }
    });
  },
);
