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
const { syncFireCatalog } = require('../apps/api/dist/firestore/catalog.js');
const { provisionFireAdmin } = require('../apps/api/dist/firestore/provision-admin.js');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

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
        FIREBASE_MEDIA_LOCAL_DIRECTORY: join(sandbox, 'media'),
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
    const scenarios = (
      process.platform === 'win32'
        ? [
            { name: 'Edge', engine: chromium, channel: 'msedge' },
            { name: 'Chrome', engine: chromium, channel: 'chrome' },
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
            .filter((node) => !node.querySelector('.pixel-icon'))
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
            await visitor.goto(origin + '/');
            await expect(visitor.locator('.brand-tree')).toBeVisible();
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
            await owner.getByRole('radio', { name: /Productor/ }).check();
            await audit(owner, `${scenario.name}: registro`);
            await responsive(owner, `${scenario.name}: registro`);
            await owner.getByLabel('Nombre completo').fill('Productor de ensayo');
            await owner.getByLabel('Correo electrónico').fill(mail);
            await owner.getByLabel('Contraseña', { exact: true }).fill(password);
            await owner.getByLabel('Nombre de tu negocio o finca').fill(business);
            await owner.getByLabel('Ubicación', { exact: true }).fill('Santiago');
            await owner.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
            await expect(
              owner.getByRole('heading', { name: 'Tu cuenta está creada' }),
            ).toBeVisible();
            await login(owner, mail);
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
            await owner.goto(origin + '/productor/productos/nuevo');
            await owner.getByLabel('Nombre', { exact: true }).fill('Mangos B7');
            await owner
              .getByLabel('Descripción', { exact: true })
              .fill('Cosecha ' + 'a'.repeat(150));
            await owner.getByLabel('Precio DOP por unidad').fill('100.50');
            await owner.getByLabel('Cantidad disponible').fill('12.125');
            await owner.getByLabel('Categoría', { exact: true }).selectOption('frutas');
            await owner.getByLabel('Unidad de venta').selectOption('libra');
            const png = await require('sharp')({
              create: { width: 20, height: 12, channels: 3, background: '#547735' },
            })
              .png()
              .toBuffer();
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
            const product = (await products.json()).data[0];
            assert.equal(product.stock, '12.125');
            await visitor.goto(origin + `/productos/${product.id}`);
            await expect(
              visitor.getByRole('heading', { name: 'Producto no disponible' }),
            ).toBeVisible();
            await login(admin, adminEmail);
            await admin.goto(origin + `/admin/productores/${producerId}`);
            await expect(
              admin.getByRole('heading', { name: `Revisar: ${business}` }),
            ).toBeVisible();
            const tabs = admin.locator('main .workspace-actions').first();
            const tab = (name) =>
              tabs
                .getByRole('button', { name, exact: true })
                .or(tabs.getByRole('link', { name, exact: true }));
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
            await admin.getByLabel('Estado de los productores').selectOption('pending');
            await expect(admin.getByRole('heading', { name: `Revisar: ${business}` })).toHaveCount(
              0,
            );
            await admin.getByRole('link', { name: `Revisar ${business}`, exact: true }).focus();
            await admin.keyboard.press('Enter');
            await expect(
              admin.getByRole('heading', { name: `Revisar: ${business}` }),
            ).toBeVisible();
            await tab('Usuarios').click();
            await expect(admin).toHaveURL(origin + '/admin/usuarios');
            await admin.goBack();
            await expect(
              admin.getByRole('heading', { name: `Revisar: ${business}` }),
            ).toBeVisible();
            await admin.goForward();
            await expect(
              admin.getByRole('heading', { name: 'Usuarios', exact: true }),
            ).toBeVisible();
            await admin.goBack();
            await expect(
              admin.getByRole('heading', { name: `Revisar: ${business}` }),
            ).toBeVisible();
            report.checks.push(
              `${scenario.name}: filtro y reapertura por teclado, URLs de secciones y atrás/adelante`,
            );
            await audit(admin, `${scenario.name}: revisión administrativa`);
            await responsive(admin, `${scenario.name}: revisión administrativa`);
            admin.once('dialog', (dialog) => dialog.accept());
            await admin.getByRole('button', { name: 'Confirmar cambio de estado' }).click();
            await expect(
              admin.getByRole('status').filter({ hasText: 'Estado actualizado y registrado.' }),
            ).toBeVisible();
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
            await admin
              .getByLabel('Motivo (obligatorio para rechazo o suspensión)')
              .fill('Ensayo de suspensión');
            admin.once('dialog', (dialog) => dialog.accept());
            await admin.getByRole('button', { name: 'Confirmar cambio de estado' }).click();
            await expect(
              admin.getByRole('status').filter({ hasText: 'Estado actualizado y registrado.' }),
            ).toBeVisible();
            await expect(
              visitor.getByRole('heading', { name: 'Producto no disponible' }),
            ).toBeVisible();
            const forbidden = await producerContext.request.get(origin + '/api/v1/admin/users');
            assert.equal(forbidden.status(), 403);
            report.checks.push(
              `${scenario.name}: conflicto conserva edición; suspensión retira detalle; rol productor no accede a admin`,
            );
            // Local SMTP and browser reset: test credentials only, never real users/provider.
            await owner.goto(origin + '/recuperar-contrasena');
            await owner.getByLabel('Correo electrónico').fill(mail);
            await owner.getByRole('button', { name: 'Solicitar enlace' }).click();
            await expect(owner.getByRole('status')).toContainText('Si la cuenta puede recuperarse');
            for (let i = 0; i < 100 && !inbox.messages.some((m) => m.to.includes(mail)); i++)
              await sleep(50);
            const message = inbox.messages.find((m) => m.to.includes(mail));
            assert.ok(message);
            const resetUrl = message.text.match(/http:\/\/[^\s]+#token=[a-f0-9]{64}/)?.[0];
            assert.ok(resetUrl);
            await owner.goto(resetUrl);
            const replacement = `Nueva ${randomBytes(18).toString('hex')}`;
            await owner.locator('input[name="password"]').fill(replacement);
            await owner.getByLabel('Repite la nueva contraseña').fill(replacement);
            await owner.getByRole('button', { name: 'Guardar nueva contraseña' }).click();
            await expect(owner.getByRole('status')).toContainText('Contraseña actualizada');
            await login(owner, mail, replacement);
            await owner.goto(origin + '/iniciar-sesion');
            await owner
              .getByRole('button', { name: 'Cerrar sesión' })
              .count()
              .then(async (count) => {
                if (count) await owner.getByRole('button', { name: 'Cerrar sesión' }).click();
              });
            await publicContext.clearCookies();
            await visitor.goto(origin + '/iniciar-sesion');
            await visitor.keyboard.press('Tab');
            await expect(visitor.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
            await visitor.keyboard.press('Enter');
            await expect
              .poll(() => visitor.evaluate(() => document.activeElement?.id))
              .toBe('contenido');
            await visitor.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
            await expect(visitor.getByLabel('Correo electrónico')).toBeFocused();
            await expect(visitor.getByRole('main').getByRole('alert')).toBeVisible();
            await audit(visitor, `${scenario.name}: errores de acceso`);
            await visitor.goto(origin + '/registro');
            const clientEmail = `${randomUUID()}@example.test`;
            await visitor.getByLabel('Nombre completo').fill('Cliente de ensayo');
            await visitor.getByLabel('Correo electrónico').fill(clientEmail);
            await visitor.getByLabel('Contraseña', { exact: true }).fill(password);
            await visitor.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
            await expect(
              visitor.getByRole('heading', { name: 'Tu cuenta está creada' }),
            ).toBeVisible();
            await login(visitor, clientEmail);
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
