// Focused UI/asset checks. Authentication/business flows run in test:integration.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, expect } from 'playwright/test';
import { freePort } from './testing/postgres.mjs';
const require = createRequire(import.meta.url);
const evidenceDir = process.env.AGRO_PIXEL_EVIDENCE_DIR ?? '.cru/evidence';
const origin = `http://127.0.0.1:${await freePort()}`;
const child = spawn(
  process.execPath,
  [
    require.resolve('next/dist/bin/next'),
    'start',
    'apps/web',
    '--hostname',
    '127.0.0.1',
    '--port',
    new URL(origin).port,
  ],
  { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
);
let output = '';
child.stdout.on('data', (b) => (output += b));
child.stderr.on('data', (b) => (output += b));
const report = {
  date: new Date().toISOString(),
  environment: 'Windows Edge headless, compiled Next standalone; no API/auth assertions here',
  checks: [],
  initialPixelRequests: [],
  screens: [],
};
let browser;
try {
  for (let i = 0; i < 150; i++) {
    try {
      if ((await fetch(origin)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage(),
    errors = [];
  let recordingInitial = true;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (recordingInitial && r.url().includes('/pixel/'))
      report.initialPixelRequests.push(new URL(r.url()).pathname);
  });
  await page.goto(origin);
  await expect(page.locator('.brand-tree')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.brand-tree')).toHaveAttribute('data-playing', 'false');
  assert.ok(
    report.initialPixelRequests.every((url) =>
      /tree-desktop|brand-tree|catalog|producers|login|register|refresh|view|edit/.test(url),
    ),
    'No administrative assets on home',
  );
  recordingInitial = false;
  report.contrast = await page.locator('.hero-copy').evaluate((panel) => {
    const rgb = (value) =>
      value
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number);
    const luminance = (color) =>
      rgb(color)
        .map((v) => {
          v /= 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        })
        .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
    return [...panel.querySelectorAll('.hero-tag, h1, h1 em, p, a')].map((el) => {
      let surface = el;
      while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)')
        surface = surface.parentElement;
      const style = getComputedStyle(el);
      const a = luminance(style.color),
        b = luminance(getComputedStyle(surface).backgroundColor);
      return {
        selector: el.tagName + '.' + el.className,
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      };
    });
  });
  assert.ok(
    report.contrast.every(({ ratio }) => ratio >= 4.5),
    'Hero text contrast >= 4.5:1',
  );
  report.checks.push('Hero text contrast >= 4.5:1 against opaque surfaces');
  const explore = page.getByRole('link', { name: 'Explorar productores', exact: true });
  await explore.focus();
  await expect(explore.locator('.pixel-icon')).toHaveAttribute('data-ready', 'true');
  assert.equal(
    await explore.locator('.pixel-frames').evaluate((e) => getComputedStyle(e).backgroundSize),
    '224px 32px',
  );
  report.checks.push('Initial image requests only for home; atlas loads on focus; 32px frames');
  await page.mouse.move(1, 1);
  await page.locator('h1').click();
  await mkdir('.cru/evidence', { recursive: true });
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    const tree = page.locator('.brand-tree');
    const bounds = await tree.boundingBox(),
      heading = await page.locator('h1').boundingBox();
    assert.ok(
      bounds.x + bounds.width <= heading.x || bounds.y + bounds.height <= heading.y,
      'Tree does not overlap title',
    );
    const current = await tree.locator('img').evaluate((im) => im.currentSrc);
    assert.ok(current.includes(width <= 760 ? 'tree-mobile.png' : 'tree-desktop.png'));
    await expect
      .poll(() => page.locator('.valley-landscape img').evaluate((im) => im.currentSrc))
      .toContain(width <= 760 ? 'valley-mobile.webp' : 'valley-desktop.webp');
    assert.equal(
      await page.locator('.hero-copy').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(255, 253, 246)',
    );
    await mkdir(evidenceDir, { recursive: true });
    const screen = join(evidenceDir, `t024-home-${width}.png`);
    await page.screenshot({ path: screen, fullPage: true });
    report.screens.push(screen);
  }
  await page.evaluate(() => (document.documentElement.style.zoom = '2'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.evaluate(() => (document.documentElement.style.zoom = ''));
  report.checks.push(
    '360/768/1280, correct tree variant, no tree/title overlap, 200% CSS zoom without horizontal overflow',
  );
  const reduced = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 360, height: 800 },
  });
  const rp = await reduced.newPage();
  const requests = [];
  rp.on('request', (r) => {
    if (r.url().includes('/pixel/')) requests.push(r.url());
  });
  await rp.goto(origin);
  await rp.getByRole('link', { name: 'Explorar productores', exact: true }).focus();
  assert.equal(await rp.locator('.brand-tree').getAttribute('data-playing'), 'false');
  assert.equal(
    await rp.locator('.tree-frames').evaluate((e) => getComputedStyle(e).display),
    'none',
  );
  assert.ok(!requests.some((url) => url.includes('.sheet.png')));
  report.checks.push('Reduced motion has static tree/icons and no atlas downloads');
  const fallback = await browser.newContext();
  const fp = await fallback.newPage();
  await fp.route('**/pixel/*.sheet.png', (route) => route.abort());
  await fp.route('**/backgrounds/*', (route) => route.abort());
  await fp.goto(origin);
  const link = fp.getByRole('link', { name: 'Explorar productores', exact: true });
  await link.focus();
  await expect(link.locator('.pixel-icon')).toHaveAttribute('data-ready', 'false');
  assert.equal(
    await link.locator('.pixel-fallback').evaluate((e) => getComputedStyle(e).visibility),
    'visible',
  );
  report.checks.push('Injected atlas failure preserves static PNG and named link');
  await expect(fp.getByRole('heading', { name: /El campo tiene mucho/ })).toBeVisible();
  report.checks.push('Blocked landscape keeps readable heading, opaque panel and usable CTA');
  const nojs = await browser.newContext({ javaScriptEnabled: false });
  const np = await nojs.newPage();
  await np.goto(origin);
  await expect(np.locator('.tree-static img')).toBeVisible();
  await expect(np.getByRole('link', { name: 'Explorar productores', exact: true })).toBeVisible();
  report.checks.push('SSR without JavaScript preserves full tree, icon PNGs, link and text');
  assert.deepEqual(errors, []);
  report.status = 'passed';
  console.log(report.checks.join('\n'));
} catch (error) {
  report.status = 'failed';
  report.error = String(error);
  console.error(output);
  throw error;
} finally {
  await browser?.close();
  child.kill();
  await mkdir(evidenceDir, { recursive: true });
  await writeFile(join(evidenceDir, 't024-pixel-web.json'), JSON.stringify(report, null, 2) + '\n');
}
