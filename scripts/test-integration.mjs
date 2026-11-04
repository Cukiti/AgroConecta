import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const env = {
  ...process.env,
  NEXT_PUBLIC_API_URL: '',
  DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://build:build@127.0.0.1:5432/build',
};
async function run(args) {
  await new Promise((done, reject) => {
    const p = spawn(process.execPath, args, { env, stdio: 'inherit', windowsHide: true });
    p.once('error', reject);
    p.once('exit', (code) => (code === 0 ? done() : reject(new Error(`Command failed: ${code}`))));
  });
}
try {
  if (!process.env.B7_SKIP_BUILD) {
    await run([process.env.npm_execpath, 'run', 'db:generate']);
    await run([process.env.npm_execpath, 'run', 'build']);
  }
  await run([
    require.resolve('firebase-tools/lib/bin/firebase.js'),
    'emulators:exec',
    '--only',
    'firestore',
    '--project',
    'demo-agroconecta-b7',
    'node --test scripts/test-integration-browser.mjs',
  ]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
