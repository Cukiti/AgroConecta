import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// One-time operator verification of the initial administrator's private setup.
// User opens the received email and sets their password themselves. No password
// or reset token is collected or written to disk by this script. Never run in CI.
function cli(command) {
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', command], {
    windowsHide: true,
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error('No se pudo autenticar el operador');
  return result.stdout;
}
const input = JSON.parse(
  cli(
    'gcloud secrets versions access 1 --secret=agroconecta-admin-bootstrap --project=agroconecta-2026',
  ),
);
const authorization =
  'Bearer ' + cli('gcloud auth print-access-token --project=agroconecta-2026').trim();
const origin = 'https://agroconecta-2026.web.app',
  documents =
    'https://firestore.googleapis.com/v1/projects/agroconecta-2026/databases/(default)/documents';
let cookie, csrf;
try {
  let r = await fetch(origin + '/api/v1/auth/login', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: input.email, password: input.password }),
  });
  input.password = '';
  assert.equal(r.status, 200, 'Inicio de sesión anterior al cambio');
  cookie = r.headers.getSetCookie()[0].split(';')[0];
  const session = await r.json();
  csrf = session.meta.csrfToken;
  assert.equal(session.data.role, 'admin');
  assert.equal(session.data.email, 'developercukiti@gmail.com');
  async function version() {
    const response = await fetch(
      `${documents}/users/${session.data.id}?mask.fieldPaths=credentialVersion`,
      { headers: { Authorization: authorization } },
    );
    assert.equal(response.status, 200);
    return Number((await response.json()).fields.credentialVersion.integerValue);
  }
  const before = await version(),
    started = Date.now();
  r = await fetch(origin + '/api/v1/auth/password-reset/request', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: input.email }),
  });
  assert.equal(r.status, 202, 'Solicitud real de recuperación');
  console.log(
    'SOLICITUD 202: revisa developercukiti@gmail.com y completa el cambio desde el enlace recibido, sin compartir contraseña ni enlace.',
  );
  let changed = false;
  for (let i = 0; i < 180; i++) {
    await new Promise((done) => setTimeout(done, 5000));
    if ((await version()) > before) {
      changed = true;
      break;
    }
  }
  assert.ok(
    changed,
    'El cambio privado no se confirmó en quince minutos; reanudar con otro enlace si venció.',
  );
  r = await fetch(origin + '/api/v1/auth/me', { headers: { Cookie: cookie } });
  assert.equal(r.status, 401, 'La sesión anterior debe quedar revocada');
  r = await fetch(documents + ':runQuery', {
    method: 'POST',
    headers: { Authorization: authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'resets' }],
        select: { fields: [{ fieldPath: 'createdAt' }, { fieldPath: 'usedAt' }] },
        where: {
          fieldFilter: {
            field: { fieldPath: 'userId' },
            op: 'EQUAL',
            value: { stringValue: session.data.id },
          },
        },
        limit: 100,
      },
    }),
  });
  assert.equal(r.status, 200);
  const rows = await r.json();
  assert.ok(
    rows.some(
      (row) =>
        Number(row.document?.fields?.createdAt?.integerValue) >= started - 10000 &&
        Number(row.document?.fields?.usedAt?.integerValue) > 0,
    ),
    'Token de esta verificación consumido',
  );
  console.log(
    'PASS: credencial cambiada por el usuario, enlace consumido y sesión administrativa anterior revocada.',
  );
} finally {
  input.password = '';
  if (cookie && csrf)
    await fetch(origin + '/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        Cookie: cookie,
        'X-CSRF-Token': csrf,
      },
      body: '{}',
    });
}
