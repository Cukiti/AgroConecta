import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const require = createRequire(import.meta.url);
const firebaseRequire = createRequire(require.resolve('firebase-admin/app'));
const { Firestore } = firebaseRequire('@google-cloud/firestore');
const { Storage } = firebaseRequire('@google-cloud/storage');
const { OAuth2Client } = firebaseRequire('google-auth-library');
const { SupabaseStore } = require('../apps/api/dist/firestore/supabase-store.js');
const { SupabaseMedia, mediaName } = require('../apps/api/dist/firestore/supabase-media.js');
const {
  marketplaceTables,
  documentKey,
} = require('../apps/api/dist/firestore/marketplace-store.js');

const sourceProject = 'agroconecta-2026';
const sourceBucket = 'agroconecta-2026-private-media';
const backupRoot = fileURLToPath(new URL('../.local/', import.meta.url));
const tables = marketplaceTables.filter((table) => table !== 'sessions' && table !== 'resets');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
class MigrationError extends Error {}

function expectedPictures(rows) {
  const names = new Set();
  for (const { storageKey, state } of rows) {
    if (state !== 'ready') continue;
    names.add(mediaName(storageKey, 'full'));
    names.add(mediaName(storageKey, 'thumbnail'));
  }
  return [...names].sort();
}

async function exportBackup() {
  if (
    process.env.FIREBASE_PROJECT_ID !== sourceProject ||
    process.env.FIREBASE_STORAGE_BUCKET !== sourceBucket ||
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.STORAGE_EMULATOR_HOST
  )
    throw new MigrationError(
      'Selecciona el proyecto y bucket de origen documentados, sin emuladores.',
    );
  const token = process.env.AGROCONECTA_GOOGLE_ACCESS_TOKEN;
  const auth = token ? new OAuth2Client() : undefined;
  auth?.setCredentials({ access_token: token });
  const db = new Firestore({ projectId: sourceProject, auth, preferRest: true });
  const bucket = new Storage({ projectId: sourceProject, authClient: auth }).bucket(sourceBucket);
  try {
    const snapshot = await db.runTransaction(
      async (tx) => {
        const documents = {};
        for (const table of tables) {
          const rows = await tx.get(db.collection(table));
          documents[table] = rows.docs.map((row) => {
            const data = row.data();
            documentKey(table, row.id);
            if (data.id !== row.id)
              throw new MigrationError('Un documento tiene un identificador incoherente.');
            return data;
          });
        }
        return documents;
      },
      { readOnly: true },
    );
    await mkdir(backupRoot, { recursive: true, mode: 0o700 });
    const folder = await mkdtemp(join(backupRoot, 'supabase-backup-'));
    const records = { version: 1, sourceProject, documents: snapshot };
    await writeFile(join(folder, 'documents.json'), JSON.stringify(records), {
      flag: 'wx',
      mode: 0o600,
    });
    console.log(JSON.stringify({ folder, ...counts(snapshot, {}) }));
    const pictures = {};
    for (const name of expectedPictures(snapshot.media)) {
      const [bytes] = await bucket
        .file(`private-media/${name}`)
        .download()
        .catch((error) => {
          if (error.code === 403)
            throw new MigrationError(
              'Los registros quedaron respaldados. Cloud Storage rechazó la descarga de fotos (HTTP 403).',
            );
          throw error;
        });
      await writeFile(join(folder, name), bytes, { flag: 'wx', mode: 0o600 });
      pictures[name] = hash(bytes);
    }
    const data = JSON.stringify({ ...records, pictures });
    await writeFile(join(folder, 'backup.json'), data, { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify({ folder, ...counts(snapshot, pictures) }));
  } finally {
    await db.terminate();
  }
}

function counts(documents, pictures) {
  return {
    documents: Object.fromEntries(tables.map((table) => [table, documents[table].length])),
    pictures: Object.keys(pictures).length,
  };
}

async function readBackup(input, recordsOnly) {
  const folder = resolve(input);
  if (
    dirname(folder) !== resolve(backupRoot) ||
    !/^supabase-backup-[A-Za-z0-9]+$/.test(basename(folder))
  )
    throw new MigrationError(
      'Selecciona una carpeta de respaldo creada por export dentro de .local.',
    );
  const file = recordsOnly ? 'documents.json' : 'backup.json';
  const backup = JSON.parse(await readFile(join(folder, file), 'utf8'));
  const { documents, pictures = {} } = backup;
  if (
    backup.version !== 1 ||
    backup.sourceProject !== sourceProject ||
    !isDeepStrictEqual(Object.keys(documents).sort(), [...tables].sort())
  )
    throw new MigrationError('El respaldo no corresponde a este proyecto.');
  for (const table of tables) {
    const keys = new Set(documents[table].map(({ id }) => documentKey(table, id)));
    if (keys.size !== documents[table].length)
      throw new MigrationError('El respaldo contiene duplicados.');
  }
  if (
    !recordsOnly &&
    !isDeepStrictEqual(Object.keys(pictures).sort(), expectedPictures(documents.media))
  )
    throw new MigrationError('Los archivos del respaldo no coinciden con sus registros.');
  let size = 0;
  for (const [name, digest] of Object.entries(pictures)) {
    const bytes = await readFile(join(folder, name));
    if (hash(bytes) !== digest)
      throw new MigrationError('Un archivo del respaldo no pasó la verificación.');
    size += bytes.length;
  }
  if (size > 1_000_000_000) throw new MigrationError('Las fotos del respaldo superan 1 GB.');
  return { folder, documents, pictures };
}

async function assertCompatible(tx, documents) {
  for (const table of tables) {
    const source = new Map(documents[table].map((row) => [row.id, row]));
    for (const row of await tx.list(table))
      if (!isDeepStrictEqual(row, source.get(row.id)))
        throw new MigrationError(
          'El destino contiene datos diferentes. Usa un proyecto Supabase exclusivo.',
        );
  }
}

async function importBackup(input, action) {
  const { folder, documents, pictures } = await readBackup(input, action === 'import-records');
  const projectRef = new URL(process.env.SUPABASE_URL).hostname.split('.')[0];
  const connection = new URL(process.env.DATABASE_URL);
  if (
    connection.searchParams.get('sslmode') !== 'verify-full' ||
    (connection.hostname !== `db.${projectRef}.supabase.co` &&
      !(
        connection.hostname.endsWith('.pooler.supabase.com') &&
        connection.username === `postgres.${projectRef}`
      ))
  )
    throw new MigrationError(
      'La base de datos con TLS y el almacenamiento deben pertenecer al mismo proyecto Supabase.',
    );
  const media = new SupabaseMedia();
  const store = new SupabaseStore();
  try {
    await store.onModuleInit();
    let names = Object.keys(pictures);
    if (action === 'restore-media') {
      names = await store.run(async (tx) => {
        const matching = [];
        for (const source of documents.media) {
          if (source.state !== 'ready') continue;
          const current = await tx.get('media', source.id);
          if (current?.state === 'ready' && current.storageKey === source.storageKey)
            matching.push(current);
        }
        return expectedPictures(matching);
      });
    } else {
      await store.run((tx) => assertCompatible(tx, documents));
    }
    await media.verifyPrivateBucket();
    for (const name of names) {
      const digest = pictures[name];
      const bytes = await readFile(join(folder, name));
      if (hash(bytes) !== digest)
        throw new MigrationError('El archivo de respaldo cambió durante la importación.');
      await media.save(name, bytes, true);
      if (hash(await media.read(name)) !== digest)
        throw new MigrationError('Un archivo cargado en Supabase no pasó la verificación.');
    }
    if (action === 'restore-media') {
      console.log(JSON.stringify({ picturesRestored: names.length }));
      return;
    }
    await store.run(async (tx) => {
      await assertCompatible(tx, documents);
      for (const table of tables) for (const row of documents[table]) tx.put(table, row);
    });
    await store.run(async (tx) => {
      await assertCompatible(tx, documents);
      for (const table of tables)
        if ((await tx.list(table)).length !== documents[table].length)
          throw new MigrationError('El total importado no coincide con el respaldo.');
    });
    console.log(JSON.stringify(counts(documents, pictures)));
  } finally {
    await store.onApplicationShutdown();
  }
}

const [action, folder, ...rest] = process.argv.slice(2);
try {
  if (!rest.length && action === 'export' && !folder) await exportBackup();
  else if (!rest.length && folder && ['import', 'import-records', 'restore-media'].includes(action))
    await importBackup(folder, action);
  else
    throw new MigrationError(
      'Uso: node scripts/migrate-supabase.mjs export | (import | import-records | restore-media) <carpeta>',
    );
} catch (error) {
  // Driver errors may contain connection or record details. Print only operation-defined errors.
  const message =
    error instanceof MigrationError ? error.message : 'Revisa accesos y configuración.';
  console.error(message);
  process.exitCode = 1;
}
