import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit, expect } from 'playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
const origin = 'https://agroconecta-2026--b8-review-rlfg6i2f.web.app';
const report = {
  date: new Date().toISOString(),
  origin,
  scope: 'Home text colors and focus only; no user acceptance or whole-site WCAG certification',
  browsers: [],
};
function rgb(value) {
  const parts = value.match(/[\d.]+/g)?.map(Number);
  assert.ok(parts && parts.length >= 3, value);
  return parts.slice(0, 3);
}
function luminance(color) {
  return rgb(color)
    .map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function ratio(a, b) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const selectors = [
  '.brand',
  '.hero-tag',
  '.hero h1',
  '.hero h1 em',
  '.hero-copy > p',
  '.hero-actions .button',
  '.hero-actions .text-link',
  '.intro-card h2',
  '.intro-card p',
  '.card-number',
  '.site-footer',
];
try {
  for (const [name, engine, channel] of [
    ['Edge', chromium, 'msedge'],
    ['Chrome', chromium, 'chrome'],
    ['Firefox Playwright', firefox],
    ['WebKit Playwright Windows', webkit],
  ]) {
    const browser = await engine.launch({ headless: true, ...(channel ? { channel } : {}) });
    try {
      const context = await browser.newContext({
          viewport: { width: 1280, height: 900 },
          reducedMotion: 'reduce',
        }),
        page = await context.newPage();
      await page.goto(origin);
      await expect(page.locator('h1')).toBeVisible();
      const axe = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      assert.deepEqual(axe.violations, []);
      const pending = axe.incomplete.flatMap((rule) =>
        rule.nodes.map((node) => ({
          rule: rule.id,
          target: node.target,
          reason: node.any.map((c) => c.data?.messageKey),
        })),
      );
      for (const node of pending) {
        assert.equal(node.rule, 'color-contrast');
        assert.deepEqual(node.target, ['.hero-tag > span[aria-hidden="true"]']);
        assert.ok(node.reason.includes('nonBmp'));
      }
      const decorative = await page
        .locator('.hero-tag > span[aria-hidden="true"]')
        .evaluate((el) => ({
          hidden: el.getAttribute('aria-hidden'),
          text: el.textContent,
          interactive: !!el.closest('a,button'),
        }));
      assert.deepEqual(decorative, { hidden: 'true', text: '●', interactive: false });
      const colors = await page.evaluate(
        (selectors) =>
          selectors.flatMap((selector) =>
            Array.from(document.querySelectorAll(selector)).map((el) => {
              const s = getComputedStyle(el);
              let bg = '';
              let node = el;
              while (node) {
                const c = getComputedStyle(node);
                if (c.backgroundImage !== 'none')
                  throw Error('Image backdrop needs separate inspection: ' + selector);
                if (
                  c.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
                  c.backgroundColor !== 'transparent'
                ) {
                  bg = c.backgroundColor;
                  break;
                }
                node = node.parentElement;
              }
              return {
                selector,
                color: s.color,
                background: bg,
                fontSize: parseFloat(s.fontSize),
                fontWeight: Number(s.fontWeight) || 400,
              };
            }),
          ),
        selectors,
      );
      for (const sample of colors) {
        sample.ratio = ratio(sample.color, sample.background);
        sample.minimum =
          sample.fontSize >= 24 || (sample.fontSize >= 18.66 && sample.fontWeight >= 700) ? 3 : 4.5;
        assert.ok(sample.ratio >= sample.minimum, JSON.stringify(sample));
      }
      const explore = page.getByRole('link', { name: 'Explorar productores', exact: true });
      await explore.hover();
      const hover = await explore.evaluate((el) => {
        const s = getComputedStyle(el);
        return { foreground: s.color, background: s.backgroundColor };
      });
      hover.ratio = ratio(hover.foreground, hover.background);
      assert.ok(hover.ratio >= 4.5);
      await page.mouse.move(1, 1);
      await explore.focus();
      const focus = await explore.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          color: s.outlineColor,
          width: parseFloat(s.outlineWidth),
          style: s.outlineStyle,
          background: getComputedStyle(document.documentElement).backgroundColor,
        };
      });
      focus.ratio = ratio(focus.color, focus.background);
      assert.ok(focus.width >= 3 && focus.style !== 'none' && focus.ratio >= 3);
      report.browsers.push({
        name,
        version: browser.version(),
        outcome: 'passed',
        colors,
        hover,
        focus,
        axeIncomplete: pending,
        decorativeResolution:
          'Marker is aria-hidden, noninteractive and supplies no information beyond the adjacent text; not a text-contrast failure.',
      });
    } finally {
      await browser.close();
    }
  }
  report.status = 'passed';
  console.log(
    'PASS: four engines; home text/background, hover and focus; Axe non-BMP marker classified as decorative, not suppressed.',
  );
} catch (error) {
  report.status = 'failed';
  report.error = String(error);
  throw error;
} finally {
  await writeFile('.cru/evidence/b8-contraste.json', JSON.stringify(report, null, 2) + '\n');
}
