import { createRequire } from 'node:module';
import { mkdir, stat } from 'node:fs/promises';
const require = createRequire(import.meta.url),
  sharp = require('sharp');
const source = 'design/backgrounds/b-valle-amanecer.png';
const target = 'apps/web/public/backgrounds';
await mkdir(target, { recursive: true });
await sharp(source)
  .resize({ width: 1600, withoutEnlargement: true })
  .webp({ quality: 82, effort: 5 })
  .toFile(`${target}/valley-desktop.webp`);
// Use the lower centre for mobile: retain the valley instead of mostly empty sky.
const { width, height } = await sharp(source).metadata();
const crop = Math.min(width, height, 600);
await sharp(source)
  .extract({ left: Math.floor((width - crop) / 2), top: height - crop, width: crop, height: crop })
  .resize(800, 800, { fit: 'cover', position: 'south' })
  .webp({ quality: 80, effort: 5 })
  .toFile(`${target}/valley-mobile.webp`);
await mkdir(`${target}/compact`, { recursive: true });
await sharp(`${target}/valley-mobile.webp`)
  .resize({ width: 640, withoutEnlargement: true })
  .webp({ quality: 72, effort: 5 })
  .toFile(`${target}/compact/valley-mobile.webp`);
for (const name of ['valley-desktop.webp', 'valley-mobile.webp', 'compact/valley-mobile.webp'])
  console.log(`${name}: ${(await stat(`${target}/${name}`)).size} bytes`);
