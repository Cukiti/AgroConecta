import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// Explicit operator check. Captures the bootstrap secret in memory; never logs it.
// Not part of CI. Requires project access through the operator's authenticated CLI.
const command = spawnSync(
  'pwsh',
  [
    '-NoProfile',
    '-Command',
    'gcloud secrets versions access 1 --secret=agroconecta-admin-bootstrap --project=agroconecta-2026',
  ],
  { windowsHide: true, encoding: 'utf8' },
);
if (command.status !== 0) throw new Error('No se pudo acceder al secreto de arranque');
const input = JSON.parse(command.stdout);
command.stdout = '';
assert.equal(input.email, 'developercukiti@gmail.com');
const origin = 'https://agroconecta-2026.web.app';
let cookie, csrf;
try {
  const response = await fetch(origin + '/api/v1/auth/login', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: input.email, password: input.password }),
  });
  input.password = '';
  assert.equal(response.status, 200, 'Acceso administrativo HTTPS');
  cookie = response.headers.getSetCookie()[0].split(';')[0];
  assert.match(cookie, /^__session=/);
  const session = await response.json();
  csrf = session.meta.csrfToken;
  assert.equal(session.data.name, 'Cukiti');
  assert.equal(session.data.role, 'admin');
  for (const path of ['/auth/me', '/admin/users', '/admin/producers', '/admin/products']) {
    const r = await fetch(origin + '/api/v1' + path, { headers: { Cookie: cookie } });
    assert.equal(r.status, 200, path);
  }
  console.log(
    'PASS: Cukiti accede como admin por HTTPS y consulta usuarios, productores y productos.',
  );
} finally {
  input.password = '';
  if (cookie && csrf) {
    const r = await fetch(origin + '/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        Cookie: cookie,
        'X-CSRF-Token': csrf,
      },
      body: '{}',
    });
    assert.equal(r.status, 204, 'Cierre de sesión de verificación');
    console.log('PASS: sesión de comprobación cerrada.');
  }
}
