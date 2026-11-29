import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';

const origin = new URL(process.env.QA_VISUAL_ORIGIN ?? 'http://127.0.0.1:4173');
assert.ok(
  origin.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname) &&
  origin.pathname === '/' && !origin.username && !origin.password && !origin.search && !origin.hash,
  'El QA visual solo se ejecuta contra un origen HTTP local.',
);
const date = process.env.QA_VISUAL_DATE ?? new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Santo_Domingo',
}).format(new Date());
assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
const widths = (process.env.QA_VISUAL_WIDTHS ?? '375,768,1024,1440').split(',').map(Number);
assert.ok(widths.length && widths.every((width) => [375, 768, 1024, 1440].includes(width)));
const screenFilter = process.env.QA_VISUAL_ONLY ? new RegExp(process.env.QA_VISUAL_ONLY) : null;
const concurrency = Number(process.env.QA_VISUAL_WORKERS ?? 3);
assert.ok(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 6);
const output = process.env.QA_VISUAL_OUTPUT ?? join('docs', 'qa', date, ...(screenFilter ? ['comprobacion'] : []));
const captures = 'pantallas';
const password = process.env.QA_VISUAL_PASSWORD;
assert.ok(password, 'Configura QA_VISUAL_PASSWORD con la frase de las cuentas locales de prueba.');
const accounts = {
  cliente: { email: process.env.QA_VISUAL_CLIENT ?? 'cliente.premium2@example.test', role: 'client' },
  productor: { email: process.env.QA_VISUAL_PRODUCER ?? 'productor.premium2@example.test', role: 'producer' },
  admin: { email: process.env.QA_VISUAL_ADMIN ?? 'admin.premium2@example.test', role: 'admin' },
};
const orderClient = process.env.QA_VISUAL_ORDER_CLIENT ?? accounts.cliente.email;
for (const email of [...Object.values(accounts).map((account) => account.email), orderClient])
  assert.match(email, /^[\w.+-]+@example\.test$/i, 'Usa exclusivamente direcciones sintéticas @example.test.');

await mkdir(join(output, captures), { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const contextOptions = { baseURL: origin.origin, reducedMotion: 'reduce', locale: 'es-DO', timezoneId: 'America/Santo_Domingo' };

async function read(context, path) {
  const response = await context.request.get('/api/v1' + path, { maxRedirects: 0 });
  assert.ok(response.ok(), `HTTP ${response.status()} al buscar datos de ensayo en ${path}.`);
  return (await response.json()).data;
}

async function signIn(context, email, role) {
  const response = await context.request.post('/api/v1/auth/login', {
    headers: { Origin: origin.origin }, data: { email, password }, maxRedirects: 0,
  });
  assert.ok(response.ok(), `HTTP ${response.status()} al abrir una cuenta sintética de rol ${role}.`);
  assert.equal((await response.json()).data.role, role);
}

const findId = (rows, hint, type) => {
  const id = (hint ? rows.find((row) => row.id === hint) : rows[0])?.id;
  assert.ok(id, `Hace falta un dato de ensayo para ${type} en la cuenta seleccionada.`);
  return id;
};

async function scenarios(contexts) {
  const [products, farms, profile, inventory, producerOrders, clientOrders, pending, offers] = await Promise.all([
    read(contexts.publico, '/catalog?availability=available&pageSize=100'),
    read(contexts.publico, '/producers?pageSize=100'),
    read(contexts.productor, '/producer/profile'),
    read(contexts.productor, '/producer/products?pageSize=100'),
    read(contexts.productor, '/producer/orders?pageSize=100'),
    read(contexts.pedidos, '/customer/orders?pageSize=100'),
    read(contexts.admin, '/admin/producers?status=pending&pageSize=100'),
    read(contexts.pedidos, '/wholesale-quotes?pageSize=100'),
  ]);
  const product = findId(products, process.env.QA_VISUAL_PRODUCT, 'producto público');
  const farm = findId(farms, process.env.QA_VISUAL_FARM, 'perfil público');
  const ownedProduct = findId(inventory, process.env.QA_VISUAL_OWN_PRODUCT, 'editor de producto');
  const buyerOrder = findId(clientOrders, process.env.QA_VISUAL_CLIENT_ORDER, 'pedido de cliente');
  const sellerOrder = findId(producerOrders, process.env.QA_VISUAL_PRODUCER_ORDER, 'pedido del productor');
  const adminFarm = findId(pending, process.env.QA_VISUAL_PENDING_FARM, 'revisión de finca pendiente');
  const checkoutFarm = process.env.QA_VISUAL_CHECKOUT_FARM ?? profile.id;
  assert.ok(farms.some(({ id }) => id === checkoutFarm), 'La finca de checkout debe estar publicada.');
  const directProduct = products.find(({ producerId }) => producerId === checkoutFarm);
  const delivered = clientOrders.find(({ status }) => status === 'DELIVERED');
  const productName = products.find(({ id }) => id === product).name;
  const farmName = farms.find(({ id }) => id === farm).businessName;
  const unavailableProduct = process.env.QA_VISUAL_UNAVAILABLE_PRODUCT;
  const unavailableFarm = process.env.QA_VISUAL_UNAVAILABLE_FARM;
  if (unavailableProduct || unavailableFarm) {
    const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
    assert.match(unavailableProduct ?? '', uuid);
    assert.match(unavailableFarm ?? '', uuid);
  }
  const row = (role, id, path, label, options = {}) => ({ role, id, path, label, ...options });
  return [
    row('publico', 'inicio', '/', 'Inicio'),
    row('publico', 'mercado', '/productos', 'Catálogo'),
    row('publico', 'ficha', `/productos/${product}`, 'Ficha pública', { heading: productName }),
    ...(unavailableProduct ? [row('publico', 'producto-retirado',
      `/productos/${unavailableProduct}?volver=${encodeURIComponent('/productores/' + unavailableFarm)}`,
      'Producto retirado con vuelta a la finca',
      { heading: 'Producto no disponible', expectedApi404: `/api/v1/products/${unavailableProduct}` })] : []),
    row('publico', 'directorio', '/productores', 'Directorio de fincas'),
    row('publico', 'finca', `/productores/${farm}`, 'Perfil público', { heading: farmName }),
    row('publico', 'login', '/iniciar-sesion', 'Inicio de sesión'),
    row('publico', 'registro', '/registro', 'Elección de rol'),
    row('publico', 'registro-productor', '/registro?rol=productor', 'Registro con Productor seleccionado'),
    row('publico', 'recuperar', '/recuperar-contrasena', 'Solicitud de recuperación'),
    row('publico', 'restablecer', '/restablecer-contrasena', 'Enlace de recuperación inválido'),
    row('publico', 'carrito-protegido', '/carrito', 'Requerimiento de sesión para carrito', { heading: 'Inicia sesión para continuar' }),
    row('publico', '404', '/pagina-inexistente', 'Página inexistente', { status: 404 }),
    row('publico', 'componentes', '/dev/ui', 'Galería local de componentes'),
    row('cliente', 'cuenta', '/cuenta', 'Cuenta del cliente'),
    row('cliente', 'carrito', '/carrito', 'Carrito'),
    row('cliente', 'checkout', `/checkout/${checkoutFarm}`, 'Revisar compra', { ready: '.checkout-grid' }),
    ...(directProduct ? [row('cliente', 'compra-directa',
      `/checkout/${checkoutFarm}?productId=${directProduct.id}&quantity=1`, 'Compra directa', { ready: '.checkout-grid' })] : []),
    row('cliente', 'guardados', '/cuenta/guardados', 'Guardados'),
    row('cliente', 'ficha-cliente', `/productos/${product}`, 'Ficha para cliente', { heading: productName }),
    row('pedidos', 'pedidos', '/cuenta/pedidos', 'Pedidos del cliente'),
    row('pedidos', 'historial', '/cuenta/pedidos?vista=historial', 'Historial del cliente'),
    row('pedidos', 'detalle-pedido', `/cuenta/pedidos/${buyerOrder}`, 'Pedido del cliente', { ready: '.order-product-lines' }),
    ...(delivered ? [row('pedidos', 'pedido-entregado', `/cuenta/pedidos/${delivered.id}`, 'Pedido entregado y reseñas', { ready: '.order-product-lines' })] : []),
    row('pedidos', 'mensajes', '/cuenta/mensajes', 'Conversaciones del cliente'),
    row('pedidos', 'chat', `/cuenta/mensajes/${buyerOrder}`, 'Chat del cliente', { ready: '#chat' }),
    row('pedidos', 'cotizaciones', `/cotizaciones${offers[0] ? `?solicitud=${offers[0].id}` : ''}`, 'Cotizaciones del cliente'),
    row('pedidos', 'notificaciones', '/notificaciones', 'Notificaciones del cliente'),
    row('productor', 'cuenta', '/cuenta', 'Cuenta del productor'),
    row('productor', 'panel', '/productor', 'Panel del productor'),
    row('productor', 'inventario', '/productor/productos', 'Inventario'),
    row('productor', 'alta', '/productor/productos/nuevo', 'Publicar producto'),
    row('productor', 'editar', `/productor/productos/${ownedProduct}/editar`, 'Editar producto', { heading: 'Editar producto' }),
    row('productor', 'perfil', '/productor/perfil', 'Editar perfil de finca'),
    row('productor', 'entregas', '/productor/entregas', 'Entregas y retiro'),
    row('productor', 'pedidos', '/productor/pedidos', 'Pedidos del productor'),
    row('productor', 'pedido', `/productor/pedidos/${sellerOrder}`, 'Pedido del productor', { ready: '.order-product-lines' }),
    row('productor', 'mensajes', '/productor/mensajes', 'Conversaciones del productor'),
    row('productor', 'chat', `/productor/mensajes/${sellerOrder}`, 'Chat del productor', { ready: '#chat' }),
    row('productor', 'cotizaciones', '/productor/cotizaciones', 'Cotizaciones del productor'),
    row('productor', 'cotizaciones-acceso', '/cotizaciones', 'Acceso a cotizaciones desde cuenta productora'),
    row('productor', 'notificaciones', '/notificaciones', 'Notificaciones del productor'),
    row('admin', 'cuenta', '/cuenta', 'Cuenta de administración'),
    row('admin', 'productores', '/admin/productores', 'Revisión de productores'),
    row('admin', 'revision', `/admin/productores/${adminFarm}`, 'Ficha de revisión', { ready: '.admin-review-cover' }),
    row('admin', 'productos', '/admin/productos', 'Moderación de productos'),
    row('admin', 'usuarios', '/admin/usuarios', 'Usuarios'),
    row('admin', 'notificaciones', '/notificaciones', 'Notificaciones de administración'),
  ];
}

function measure() {
  const root = document.documentElement;
  const tolerance = 1;
  const lines = (value) => value?.replace(/\s+/g, ' ').trim().slice(0, 90);
  const label = (element) => {
    const labelled = element.getAttribute('aria-labelledby')?.split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent).join(' ');
    const nativeLabels = Array.from(element.labels ?? []).map((item) => item.textContent).join(' ');
    return lines(labelled || element.getAttribute('aria-label') || nativeLabels ||
      element.innerText || element.getAttribute('alt') || element.getAttribute('title')) || element.tagName.toLowerCase();
  };
  const visible = (element) => {
    const rect = element.getBoundingClientRect();
    const details = element.closest('details:not([open])');
    return rect.width > 0 && rect.height > 0 && element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
      (!details || details.querySelector(':scope > summary')?.contains(element)) &&
      !element.closest('[inert], [aria-hidden="true"], dialog:not([open])') &&
      getComputedStyle(element).clipPath !== 'inset(50%)';
  };
  const bounds = (element) => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    const clipped = { left, top, right, bottom };
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (!/(auto|scroll|hidden|clip)/.test(style.overflow)) continue;
      const rect = parent.getBoundingClientRect();
      if (style.overflowX !== 'visible') {
        clipped.left = Math.max(clipped.left, rect.left);
        clipped.right = Math.min(clipped.right, rect.right);
      }
      if (style.overflowY !== 'visible') {
        clipped.top = Math.max(clipped.top, rect.top);
        clipped.bottom = Math.min(clipped.bottom, rect.bottom);
      }
    }
    return clipped;
  };
  const controlSelector = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]';
  const candidates = [...document.querySelectorAll(controlSelector)].filter((element) =>
    visible(element) && !element.matches(':disabled,[aria-disabled=true]') &&
    !element.classList.contains('skip-link') && getComputedStyle(element).pointerEvents !== 'none',
  );
  const controls = candidates.map((element) => {
    const hit = element.matches('input:is([type=checkbox],[type=radio],[type=file])') &&
      [...(element.labels ?? [])].find(visible);
    const target = hit || element;
    return { element, target, label: label(element), rect: bounds(target) };
  }).filter(({ rect }) => rect.right > rect.left && rect.bottom > rect.top);
  const small = controls.flatMap(({ element, target, rect, label: name }) => {
    const full = target.getBoundingClientRect();
    const carousel = element.closest('.carousel-track');
    const width = Number((carousel ? full.width : rect.right - rect.left).toFixed(2));
    const height = Number((carousel ? full.height : rect.bottom - rect.top).toFixed(2));
    if (width >= 44 && height >= 44) return [];
    const inline = element.matches('a') && !!element.closest('p, small') && getComputedStyle(element).display === 'inline';
    return [{ name, width, height, inline }];
  });
  function overlayFor(element) {
    for (let current = element; current && current !== document.body; current = current.parentElement) {
      if (['fixed', 'sticky'].includes(getComputedStyle(current).position)) return current;
    }
    return null;
  }
  const overlaps = [];
  const overlays = [];
  for (const [index, a] of controls.entries()) {
    for (const b of controls.slice(index + 1)) {
      if (a.target.contains(b.target) || b.target.contains(a.target)) continue;
      if (a.element.closest('.ui-dialog') !== b.element.closest('.ui-dialog')) continue;
      const width = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const height = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (width < 2 || height < 2) continue;
      const galleryLayers = a.element.closest('.detail-main-photo') &&
        a.element.closest('.detail-main-photo') === b.element.closest('.detail-main-photo') &&
        Boolean(a.element.closest('.detail-gallery-arrows')) !== Boolean(b.element.closest('.detail-gallery-arrows'));
      const collection = galleryLayers || overlayFor(a.element) !== overlayFor(b.element) ? overlays : overlaps;
      collection.push({ names: [a.label, b.label], width: Math.round(width), height: Math.round(height) });
    }
  }
  const clipping = [...document.querySelectorAll('button,a.btn,label,.pixel-label,[role=tab],summary')]
    .filter((element) => visible(element) && element.innerText?.trim() &&
      element.clientWidth > 2 && element.scrollWidth > element.clientWidth + tolerance)
    .map((element) => ({ name: label(element), extra: element.scrollWidth - element.clientWidth }));
  const images = [...document.images].filter((image) => {
    const rect = bounds(image);
    const closedDetails = image.closest('details:not([open])');
    return (!closedDetails || closedDetails.querySelector(':scope > summary')?.contains(image)) &&
      image.getClientRects().length > 0 && rect.right > rect.left && rect.bottom > rect.top &&
      (image.currentSrc || image.getAttribute('src')) && image.naturalWidth === 0;
  }).map((image) => ({ url: new URL(image.currentSrc || image.src).pathname, complete: image.complete }));
  const unnamed = controls.filter(({ label: name, element }) => name === element.tagName.toLowerCase() ||
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(name)).map(({ label: name }) => name);
  return {
    overflow: Math.max(0, root.scrollWidth - root.clientWidth),
    widths: { available: root.clientWidth, document: root.scrollWidth },
    headings: [...document.querySelectorAll('main h1')].filter(visible).map(label),
    small, overlaps, overlays, clipping, images, unnamed,
  };
}

async function loadVisibleImages(page) {
  await page.evaluate(async () => {
    const step = Math.floor(innerHeight * 0.85);
    for (let y = step; y < document.documentElement.scrollHeight && y <= step * 24; y += step) {
      window.scrollTo(0, y);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
    window.scrollTo(0, 0);
  });
}

async function keyboardFocus(page) {
  const samples = [];
  for (const phase of ['entrada', 'contenido']) {
    if (phase === 'contenido') await page.evaluate(() => {
      const content = document.querySelector('dialog[open]') ?? document.querySelector('main#contenido:not(.route-skeleton)');
      content?.focus({ preventScroll: true });
    });
    for (let index = 0; index < (phase === 'entrada' ? 4 : 8); index++) {
      await page.keyboard.press('Tab');
      const sample = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return null;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const name = element.getAttribute('aria-label') || element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 75) ||
          element.labels?.[0]?.textContent?.trim() || element.tagName.toLowerCase();
        const left = Math.max(0, rect.left), top = Math.max(0, rect.top);
        const right = Math.min(innerWidth, rect.right), bottom = Math.min(innerHeight, rect.bottom);
        const offscreen = right <= left || bottom <= top;
        const hit = !offscreen && document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return {
          name, keyboard: element.matches(':focus-visible'),
          indicator: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 1,
          offscreen, covered: Boolean(hit && !element.contains(hit) && !hit.contains(element)),
        };
      });
      if (!sample) break;
      samples.push({ phase, ...sample });
    }
  }
  return samples;
}

async function inspect(context, task) {
  const { path, width, scale } = task;
  const page = await context.newPage();
  const consoleErrors = new Set();
  const httpErrors = new Set();
  const imageFallbacks = new Set();
  const networkErrors = new Set();
  const expectedHttp = new Set();
  page.on('pageerror', (error) => consoleErrors.add(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/^Failed to load resource/.test(message.text()))
      consoleErrors.add(message.text());
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    const url = new URL(response.url());
    const entry = `${response.status()} ${url.pathname}`;
    if (response.status() === 404 && ((task.status === 404 && url.pathname === path) ||
      url.pathname === task.expectedApi404)) {
      expectedHttp.add(entry);
      return;
    }
    if (response.request().resourceType() === 'image' && url.pathname.startsWith('/api/v1/media/'))
      imageFallbacks.add(entry);
    else httpErrors.add(entry);
  });
  page.on('requestfailed', (request) => {
    const error = request.failure()?.errorText;
    if (error && error !== 'net::ERR_ABORTED') networkErrors.add(`${error} ${new URL(request.url()).pathname}`);
  });
  const base = `${task.role}-${task.id}-${width}${scale === 200 ? '-texto-200' : ''}`;
  const screenshot = `${captures}/${base}.jpg`;
  try {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript((textScale) => localStorage.setItem('agroconecta:text-size', String(textScale)), scale);
    const response = await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 15000 });
    assert.equal(new URL(page.url()).origin, origin.origin, 'La pantalla redirigió fuera del origen local.');
    await page.locator('main#contenido:not(.route-skeleton)').first().waitFor({ state: 'visible', timeout: 12000 });
    const readiness = [];
    if (task.ready) readiness.push(page.locator(task.ready).first());
    if (task.heading) readiness.push(page.locator('main h1').filter({ hasText: task.heading }).first());
    const states = await Promise.allSettled(readiness.map((item) => item.waitFor({ state: 'visible', timeout: 8000 })));
    const notReady = states.some((state) => state.status === 'rejected');
    await page.waitForFunction((value) => document.documentElement.dataset.textSize === String(value), scale, { timeout: 6000 });
    await page.waitForLoadState('networkidle', { timeout: 6500 }).catch(() => undefined);
    await loadVisibleImages(page);
    await page.screenshot({ path: join(output, screenshot), fullPage: true, type: 'jpeg', quality: 78, animations: 'disabled', timeout: 15000 });
    const sizes = await page.evaluate(measure);
    const main = await page.locator('main#contenido').filter({ visible: true }).first().innerText();
    const audit = width === 375 && scale === 100 ? await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze() : null;
    const focus = width === 375 ? await keyboardFocus(page) : [];
    return {
      ...task, screenshot, status: response?.status(), expectedStatus: task.status ?? 200, ...sizes,
      unexpectedScreen: notReady || !sizes.headings.length ||
        (task.role !== 'publico' && /^(?:Inicia sesión para continuar|Acceso restringido|Comprobando sesión…)/.test(main)),
      axe: audit?.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })),
      incomplete: audit?.incomplete.map(({ id }) => id), focus, consoleErrors: [...consoleErrors], httpErrors: [...httpErrors],
      imageFallbacks: [...imageFallbacks], networkErrors: [...networkErrors], expectedHttp: [...expectedHttp],
    };
  } catch (error) {
    return { ...task, inspectionError: error.message.split('\n')[0], consoleErrors: [...consoleErrors], httpErrors: [...httpErrors], networkErrors: [...networkErrors] };
  } finally {
    await page.close();
  }
}

const issues = (entry) => [
  ...(entry.inspectionError ? [`Inspección: ${entry.inspectionError}`] : []),
  ...(entry.status && entry.status !== entry.expectedStatus ? [`HTTP ${entry.status}`] : []),
  ...(entry.unexpectedScreen ? ['No se alcanzó el estado de pantalla esperado'] : []),
  ...(entry.overflow > 1 ? [`desborde ${entry.overflow} px`] : []),
  ...[
    ['controles <44 px', entry.small?.filter((target) => !target.inline)],
    ['cruces', entry.overlaps], ['textos cortados', entry.clipping], ['imágenes rotas', entry.images?.filter((image) => image.complete)],
    ['controles sin nombre', entry.unnamed], ['errores de consola', entry.consoleErrors], ['respuestas fallidas', entry.httpErrors],
    ['errores de red', entry.networkErrors], ['hallazgos axe', entry.axe],
    ['pasos de foco para revisar', entry.focus?.filter((step) => !step.indicator || step.offscreen || step.covered)],
  ].flatMap(([name, values]) => values?.length ? [`${values.length} ${name}`] : []),
];

const rows = [];
try {
  const contexts = {};
  for (const role of ['publico', 'cliente', 'pedidos', 'productor', 'admin']) {
    contexts[role] = await browser.newContext(contextOptions);
    if (role === 'pedidos') await signIn(contexts[role], orderClient, 'client');
    else if (role !== 'publico') {
      const account = accounts[role];
      await signIn(contexts[role], account.email, account.role);
    }
  }
  const screens = (await scenarios(contexts)).filter((screen) => !screenFilter || screenFilter.test(`${screen.role}/${screen.id}`));
  assert.ok(screens.length, 'El filtro no seleccionó ninguna pantalla.');
  const largeTextContexts = {};
  if (widths.includes(375) && process.env.QA_VISUAL_TEXT_200 !== '0') {
    for (const [role, context] of Object.entries(contexts)) {
      largeTextContexts[role] = await browser.newContext({ ...contextOptions, storageState: await context.storageState() });
    }
  }
  const tasks = screens.flatMap((screen) => widths.flatMap((width) => [
    { ...screen, width, scale: 100 },
    ...(width === 375 && process.env.QA_VISUAL_TEXT_200 !== '0' ? [{ ...screen, width, scale: 200 }] : []),
  ]));
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < tasks.length) {
      const index = next++;
      const task = tasks[index];
      const context = (task.scale === 200 ? largeTextContexts : contexts)[task.role];
      rows[index] = await inspect(context, task);
      console.log(`[${index + 1}/${tasks.length}] ${task.role}/${task.id} ${task.width} px · ${task.scale}%`);
    }
  }));
  await writeFile(join(output, 'matriz.json'), JSON.stringify({
    origin: origin.origin, edge: browser.version(), date, widths, partial: Boolean(screenFilter), rows,
  }, null, 2) + '\n');
  const report = [
    `# QA visual de AgroConecta · ${date}`,
    '',
    `Edge ${browser.version()} en localhost, ${rows.filter((entry) => entry.screenshot).length} capturas de página completa y ${screens.length} escenarios. La revisión visual corresponde al usuario.`,
    '',
    'La matriz incluye una página 404 esperada. El JSON conserva enlaces en texto corrido de menos de 44 px, cruces de capas fijas y respuestas fallidas de variantes de imagen. Axe se ejecuta a 375 px con texto normal.',
    '',
    '[Mediciones por ancho y los elementos observados](matriz.json)',
    '',
    '| Pantalla | Ruta | Capturas | Observaciones por combinación |',
    '| --- | --- | --- | --- |',
    ...screens.map((screen) => {
      const entries = rows.filter((entry) => entry.role === screen.role && entry.id === screen.id);
      const images = entries.filter((entry) => entry.screenshot).map((entry) =>
        `[${entry.width}${entry.scale === 200 ? ' al 200%' : ''}](${entry.screenshot})`).join(' · ');
      const findings = entries.flatMap((entry) => {
        const reported = issues(entry);
        return reported.length ? [`${entry.width}${entry.scale === 200 ? ' al 200%' : ''}: ${reported.join(', ')}`] : [];
      });
      return `| ${screen.label} | \`${screen.path}\` | ${images || '—'} | ${findings.join('<br>') || 'Sin hallazgos automáticos'} |`;
    }),
    '',
  ].join('\n');
  const reportPath = join(output, 'informe.md');
  const previous = await readFile(reportPath, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  const start = '<!-- qa-visual:start -->', end = '<!-- qa-visual:end -->';
  const generated = /<!-- qa-visual:start -->[\s\S]*?<!-- qa-visual:end -->/;
  const block = `${start}\n${report}${end}`;
  const content = generated.test(previous)
    ? previous.replace(generated, () => block).trimEnd()
    : [previous.trimEnd(), block].filter(Boolean).join('\n\n');
  await writeFile(reportPath, content + '\n');
  const broken = rows.filter((entry) => entry.inspectionError || entry.unexpectedScreen || entry.status !== entry.expectedStatus);
  if (broken.length) process.exitCode = 1;
  console.log(`Informe: ${reportPath} · ${broken.length} pantallas incompletas de ${rows.length} verificaciones.`);
} finally {
  await browser.close();
}
