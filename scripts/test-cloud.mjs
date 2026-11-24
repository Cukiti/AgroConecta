import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url),
  sharp = require('sharp');
const project = 'agroconecta-2026',
  origin = process.env.AGRO_CLOUD_ORIGIN ?? `https://${project}.web.app`;
if (
  origin !== `https://${project}.web.app` &&
  !/^https:\/\/agroconecta-2026--b8-review-[a-z0-9]+\.web\.app$/.test(origin)
)
  throw new Error('Use only the owned AgroConecta live or b8-review origin');
const root = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
// Capture OAuth in memory only; never emit tokens or credentials to logs/files.
const credential = spawnSync(
  'pwsh',
  ['-NoProfile', '-Command', `gcloud auth print-access-token --project=${project}`],
  { encoding: 'utf8', windowsHide: true },
);
if (credential.status !== 0) throw new Error('gcloud authentication required');
const authorization = `Bearer ${credential.stdout.trim()}`;
const hash = (value) => createHash('sha256').update(value).digest('hex');
const mail = `hosting-${randomUUID()}@example.test`,
  password = `Ensayo ${randomBytes(20).toString('hex')}`;
let userId, profileId, sessionId, mediaId, storageKey, productId, cookie, csrf;
const json = async (path, { body, method = 'GET', auth = false } = {}) => {
  const response = await fetch(origin + path, {
    method,
    headers: {
      ...(body ? { Origin: origin, 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Cookie: cookie, 'X-CSRF-Token': csrf } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return response;
};
async function document(path) {
  const r = await fetch(`${root}/${path}`, { headers: { Authorization: authorization } });
  assert.equal(r.status, 200, `Read test-owned document ${path}`);
  return (await r.json()).fields;
}
try {
  for (const path of ['/', '/productores', '/iniciar-sesion', '/productos/' + randomUUID()])
    assert.equal((await fetch(origin + path)).status, 200, path);
  const health = await (await fetch(origin + '/health')).json();
  assert.equal(health.provider, 'firestore');
  assert.equal(health.database, 'ok');
  const categories = await (await json('/api/v1/categories')).json();
  assert.equal(categories.data.length, 4);
  let r = await json('/api/v1/auth/register', {
    method: 'POST',
    body: {
      name: 'Ensayo técnico temporal',
      email: mail,
      password,
      role: 'producer',
      producer: { businessName: 'Ensayo temporal de hosting', location: 'Entorno de verificación' },
    },
  });
  assert.equal(r.status, 201, await r.clone().text());
  userId = (await r.json()).data.id;
  r = await json('/api/v1/auth/login', { method: 'POST', body: { email: mail, password } });
  assert.equal(r.status, 200, await r.clone().text());
  const set = r.headers.getSetCookie()[0];
  assert.match(set, /^__session=/);
  assert.match(set, /Secure/);
  assert.match(set, /HttpOnly/);
  cookie = set.split(';')[0];
  sessionId = hash(cookie.split('=')[1]);
  csrf = (await r.json()).meta.csrfToken;
  assert.equal(
    (await json('/api/v1/auth/me', { auth: true })).status,
    200,
    'Hosting must forward __session',
  );
  r = await json('/api/v1/producer/profile', { auth: true });
  assert.equal(r.status, 200);
  profileId = (await r.json()).data.id;
  const bytes = await sharp({
    create: { width: 12, height: 8, channels: 3, background: '#547735' },
  })
    .png()
    .toBuffer();
  const form = new FormData();
  form.set('purpose', 'product');
  form.set('file', new Blob([bytes], { type: 'image/png' }), 'ensayo.png');
  r = await fetch(origin + '/api/v1/producer/media', {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie, 'X-CSRF-Token': csrf },
    body: form,
  });
  assert.equal(r.status, 201, await r.clone().text());
  mediaId = (await r.json()).data.id;
  const media = await document(`media/${mediaId}`);
  assert.equal(media.ownerUserId.stringValue, userId);
  storageKey = media.storageKey.stringValue;
  assert.match(storageKey, /^[a-f0-9-]{36}$/);
  assert.equal(
    (await json(`/api/v1/media/${mediaId}`, { auth: true })).status,
    200,
    'Cloud Storage download via API',
  );
  assert.equal((await json(`/api/v1/media/${mediaId}`)).status, 404, 'Private image');
  r = await json('/api/v1/producer/products', {
    method: 'POST',
    auth: true,
    body: {
      name: 'Ensayo temporal',
      description: 'Se elimina al terminar la verificación',
      price: '100.50',
      currency: 'DOP',
      stock: '2.125',
      unitCode: 'libra',
      categoryCode: 'frutas',
      imageAssetIds: [mediaId],
    },
  });
  assert.equal(r.status, 201, await r.clone().text());
  productId = (await r.json()).data.id;
  assert.equal(
    (await json(`/api/v1/products/${productId}`)).status,
    404,
    'Pending producer remains private',
  );
  r = await json(`/api/v1/producer/products/${productId}`, {
    method: 'PATCH',
    auth: true,
    body: { version: 1, stock: '0' },
  });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).data.stock, '0');
  assert.equal(
    (await json('/api/v1/auth/logout', { method: 'POST', auth: true, body: {} })).status,
    204,
  );
  assert.equal((await json('/api/v1/auth/me', { auth: true })).status, 401);
  console.log(
    'PASS: HTTPS Hosting, SSR, Firestore real, cookie Secure reenviada, CSRF, Cloud Storage privado, producto/stock y logout.',
  );
} finally {
  // Delete only newly created synthetic entities after verifying their ownership.
  const paths = [];
  if (userId) {
    const user = await document(`users/${userId}`);
    assert.equal(user.emailCanonical.stringValue, mail);
    profileId ??= user.producerId?.stringValue;
    paths.push(`users/${userId}`, `emails/${hash(mail)}`);
  }
  if (profileId) {
    assert.equal((await document(`profiles/${profileId}`)).userId.stringValue, userId);
    paths.push(`profiles/${profileId}`);
  }
  if (sessionId) paths.push(`sessions/${sessionId}`);
  if (productId) {
    assert.equal((await document(`products/${productId}`)).producerId.stringValue, profileId);
    paths.push(`products/${productId}`);
  }
  if (mediaId) {
    const media = await document(`media/${mediaId}`);
    assert.equal(media.ownerUserId.stringValue, userId);
    storageKey ??= media.storageKey.stringValue;
    paths.push(`media/${mediaId}`);
  }
  if (paths.length) {
    const r = await fetch(root + ':commit', {
      method: 'POST',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: paths.map((path) => ({
          delete: `projects/${project}/databases/(default)/documents/${path}`,
        })),
      }),
    });
    assert.equal(r.status, 200, 'Cleanup synthetic documents');
  }
  if (storageKey) {
    assert.match(storageKey, /^[a-f0-9-]{36}$/);
    for (const variant of ['full', 'thumbnail']) {
      const r = await fetch(
        `https://storage.googleapis.com/storage/v1/b/${project}-private-media/o/${encodeURIComponent(`private-media/${storageKey}-${variant}.webp`)}`,
        { method: 'DELETE', headers: { Authorization: authorization } },
      );
      assert.ok([204, 404].includes(r.status), 'Cleanup synthetic image');
    }
  }
  console.log(
    'CLEANUP: solo documentos e imágenes sintéticos de esta ejecución; catálogo inicial conservado.',
  );
}
