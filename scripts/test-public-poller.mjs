import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(
  new URL('../apps/web/app/lib/public-poller.ts', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
}).outputText;
const { createPublicPoller } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);
const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
function fixture(t, extra = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const calls = [],
    states = [];
  const env = { visible: true, online: true };
  const poller = createPublicPoller({
    load: (signal) => {
      const pending = deferred();
      calls.push({ ...pending, signal });
      return pending.promise;
    },
    publish: (state) => states.push(state),
    visible: () => env.visible,
    online: () => env.online,
    notFound: (error) => error?.status === 404,
    ...extra,
  });
  t.after(() => poller.stop());
  poller.start();
  return { poller, calls, states, env };
}
test('sondeo secuencial espera a completar antes de programar; no solapa peticiones lentas', async (t) => {
  const f = fixture(t, { timeoutMs: 10000 });
  assert.equal(f.calls.length, 1);
  t.mock.timers.tick(5000);
  await flush();
  assert.equal(f.calls.length, 1);
  f.calls[0].resolve('uno');
  await flush();
  assert.equal(f.states.at(-1).data, 'uno');
  t.mock.timers.tick(1999);
  await flush();
  assert.equal(f.calls.length, 1);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(f.calls.length, 2);
});
test('foco/recarga invalida respuesta anterior y agrupa solicitudes hasta terminar su aborto', async (t) => {
  const f = fixture(t);
  f.poller.refresh();
  f.poller.refresh();
  assert.equal(f.calls[0].signal.aborted, true);
  assert.equal(f.calls.length, 1);
  f.calls[0].resolve('respuesta antigua');
  await flush();
  assert.equal(f.calls.length, 2);
  assert.equal(
    f.states.some((state) => state.data === 'respuesta antigua'),
    false,
  );
  f.calls[1].resolve('actual');
  await flush();
  assert.equal(f.states.at(-1).data, 'actual');
  assert.equal(f.states.at(-1).status, 'ready');
});
test('ocultar/desconectar pausa; volver visible y online exige revalidar inmediatamente', async (t) => {
  const f = fixture(t);
  f.calls[0].resolve('dato');
  await flush();
  f.env.visible = false;
  f.poller.refresh();
  assert.equal(f.states.at(-1).status, 'paused');
  t.mock.timers.tick(10000);
  await flush();
  assert.equal(f.calls.length, 1);
  f.env.online = false;
  f.poller.refresh();
  assert.equal(f.states.at(-1).status, 'offline');
  assert.equal(f.states.at(-1).data, 'dato');
  f.env.visible = true;
  f.env.online = true;
  f.poller.refresh();
  assert.equal(f.states.at(-1).status, 'pending');
  assert.equal(f.calls.length, 2);
  f.calls[1].resolve('nuevo');
  await flush();
  assert.equal(f.states.at(-1).status, 'ready');
});
test('fallo conserva dato marcado como error; 404 borra el recurso y sigue reintentando', async (t) => {
  const f = fixture(t);
  f.calls[0].resolve('dato');
  await flush();
  t.mock.timers.tick(2000);
  f.calls[1].reject(new Error('red'));
  await flush();
  assert.equal(f.states.at(-1).status, 'error');
  assert.equal(f.states.at(-1).data, 'dato');
  t.mock.timers.tick(2000);
  f.calls[2].reject({ status: 404 });
  await flush();
  assert.equal(f.states.at(-1).status, 'not_found');
  assert.equal(f.states.at(-1).data, undefined);
  t.mock.timers.tick(2000);
  f.calls[3].resolve('visible otra vez');
  await flush();
  assert.equal(f.states.at(-1).status, 'ready');
});
test('timeout aborta y marca error sin aceptar una respuesta tardía ni solapar conexiones', async (t) => {
  const f = fixture(t);
  t.mock.timers.tick(2500);
  await flush();
  assert.equal(f.calls[0].signal.aborted, true);
  assert.equal(f.states.at(-1).status, 'error');
  t.mock.timers.tick(10000);
  await flush();
  assert.equal(f.calls.length, 1);
  f.calls[0].resolve('tardía');
  await flush();
  assert.equal(
    f.states.some((state) => state.data === 'tardía'),
    false,
  );
  t.mock.timers.tick(2000);
  await flush();
  assert.equal(f.calls.length, 2);
});
test('desmontar cancela temporizadores/solicitud e ignora cualquier respuesta tardía', async (t) => {
  const f = fixture(t);
  f.poller.stop();
  assert.equal(f.calls[0].signal.aborted, true);
  const count = f.states.length;
  f.calls[0].resolve('tardía');
  await flush();
  t.mock.timers.tick(10000);
  await flush();
  assert.equal(f.calls.length, 1);
  assert.equal(f.states.length, count);
  f.poller.start();
  assert.equal(f.calls.length, 1);
});
