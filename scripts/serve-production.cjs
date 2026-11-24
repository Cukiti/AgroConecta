require('reflect-metadata');
const { resolve } = require('node:path');
const { createServer } = require('node:http');
const express = require('express');
const next = require('next');
const { NestFactory } = require('@nestjs/core');
const { ExpressAdapter } = require('@nestjs/platform-express');
const { usesMarketplaceStore } = require('../apps/api/dist/firestore/marketplace-store.js');
if (process.env.DATABASE_PROVIDER === 'supabase' && process.env.RENDER_EXTERNAL_URL)
  process.env.WEB_ORIGIN ??= process.env.RENDER_EXTERNAL_URL;
const { AppModule } = require('../apps/api/dist/app.module.js');
const { configureHttp } = require('../apps/api/dist/configure-http.js');

async function main() {
  if (!usesMarketplaceStore()) throw new Error('Production requires Firestore or Supabase');
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.DATABASE_PROVIDER === 'firestore' &&
    process.env.AUTH_COOKIE_NAME !== '__session'
  )
    throw new Error('Hosting requires __session');
  const api = express();
  api.disable('x-powered-by');
  const nest = await NestFactory.create(AppModule, new ExpressAdapter(api), { bodyParser: false });
  configureHttp(nest);
  await nest.init();
  const web = next({ dev: false, dir: resolve(__dirname, '../apps/web') });
  await web.prepare();
  const handle = web.getRequestHandler();
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/health' || path === '/api' || path.startsWith('/api/')) api(req, res);
    else {
      // Keep the prerendered home page out of the Hosting CDN across releases.
      if (path === '/') res.setHeader('Cache-Control', 'private, no-store');
      handle(req, res);
    }
  });
  server.listen(Number(process.env.PORT ?? 8080), '0.0.0.0', () =>
    console.log('AgroConecta ready'),
  );
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      await nest.close();
      await web.close();
    });
    setTimeout(() => process.exit(1), 9000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
