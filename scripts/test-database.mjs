import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import EmbeddedPostgres from 'embedded-postgres';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const apiRoot = resolve(root, 'apps/api');
const migrationRoot = resolve(apiRoot, 'prisma/migrations');
const initial = '20261104000100_development_base';
const domain = '20261104000200_b0_domain';
const prismaCli = resolve(root, 'node_modules/prisma/build/index.js');

async function freePort() {
  const server = createServer();
  await new Promise((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  return port;
}
async function prisma(args, url, config) {
  assert.equal(new URL(url).hostname, '127.0.0.1');
  assert.ok(['b0_empty', 'b0_upgrade'].includes(new URL(url).pathname.slice(1)));
  const result = await new Promise((done, reject) => {
    const child = spawn(process.execPath, [prismaCli, ...args, '--config', config], {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: url },
      windowsHide: true,
    });
    let output = '';
    child.stdout.on('data', (data) => {
      output += data;
    });
    child.stderr.on('data', (data) => {
      output += data;
    });
    child.once('error', reject);
    child.once('close', (code) => done({ code, output }));
  });
  assert.equal(result.code, 0, result.output.replaceAll(url, '[test database]'));
}

test(
  'B0 PostgreSQL aislado: migraciones, actualización, restricciones y transacciones',
  { timeout: 180000 },
  async (t) => {
    const sandbox = await mkdtemp(join(tmpdir(), 'agroconecta-b0-'));
    // The only cluster this runner can manage is a new temporary directory/port, never .local or DATABASE_URL.
    assert.equal(dirname(resolve(sandbox)), resolve(tmpdir()));
    assert.ok(basename(sandbox).startsWith('agroconecta-b0-'));
    const port = await freePort();
    const password = randomBytes(24).toString('hex');
    const pg = new EmbeddedPostgres({
      databaseDir: join(sandbox, 'cluster'),
      port,
      user: 'b0_test',
      password,
      persistent: true,
      authMethod: 'scram-sha-256',
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      postgresFlags: ['-h', '127.0.0.1'],
      onLog: () => {},
      onError: () => {},
    });
    const connections = [];
    let started = false;
    let initialized = false;
    try {
      await pg.initialise();
      initialized = true;
      await pg.start();
      started = true;
      for (const db of ['b0_empty', 'b0_upgrade']) await pg.createDatabase(db);
      const urlFor = (db) => `postgresql://b0_test:${password}@127.0.0.1:${port}/${db}`;
      const configPath = join(sandbox, 'prisma.config.mjs');
      const staging = join(sandbox, 'migrations');
      await mkdir(staging);
      await cp(join(migrationRoot, 'migration_lock.toml'), join(staging, 'migration_lock.toml'));
      await cp(join(migrationRoot, initial), join(staging, initial), { recursive: true });
      await writeFile(
        configPath,
        `import { defineConfig } from ${JSON.stringify(pathToFileURL(require.resolve('prisma/config')).href)};\nexport default defineConfig({ schema: ${JSON.stringify(join(apiRoot, 'prisma/schema.prisma'))}, migrations: { path: ${JSON.stringify(staging)} }, datasource: { url: process.env.DATABASE_URL } });\n`,
      );
      const connect = async (db) => {
        const client = pg.getPgClient(db, '127.0.0.1');
        await client.connect();
        connections.push(client);
        return client;
      };
      const upgrade = await connect('b0_upgrade');
      await prisma(['migrate', 'deploy'], urlFor('b0_upgrade'), configPath);
      await upgrade.query('INSERT INTO "DevelopmentMarker" DEFAULT VALUES');
      await cp(join(migrationRoot, domain), join(staging, domain), { recursive: true });
      await t.test(
        'actualiza historial existente conservando el marcador y registra ambas migraciones',
        async () => {
          await prisma(['migrate', 'deploy'], urlFor('b0_upgrade'), configPath);
          assert.equal(
            (await upgrade.query('SELECT count(*)::int AS n FROM "DevelopmentMarker"')).rows[0].n,
            1,
          );
          assert.equal(
            (
              await upgrade.query(
                'SELECT count(*)::int AS n FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL',
              )
            ).rows[0].n,
            2,
          );
        },
      );
      const db = await connect('b0_empty');
      await t.test(
        'historial completo aplica desde vacío y coincide con schema Prisma',
        async () => {
          await prisma(['migrate', 'deploy'], urlFor('b0_empty'), configPath);
          await prisma(
            [
              'migrate',
              'diff',
              '--from-config-datasource',
              '--to-schema',
              join(apiRoot, 'prisma/schema.prisma'),
              '--exit-code',
            ],
            urlFor('b0_empty'),
            configPath,
          );
          const tables = await db.query(
            `SELECT tablename FROM pg_tables WHERE schemaname='public'`,
          );
          for (const name of [
            'User',
            'ProducerProfile',
            'Product',
            'MediaAsset',
            'Session',
            'PasswordReset',
            'ModerationEvent',
            'DevelopmentMarker',
          ])
            assert.ok(tables.rows.some((r) => r.tablename === name));
        },
      );
      const user = (
        await db.query(
          `INSERT INTO "User" (name,"emailCanonical","passwordHash",role) VALUES ('Productor','test@example.com','synthetic-hash','producer') RETURNING id`,
        )
      ).rows[0].id;
      const producer = (
        await db.query(
          `INSERT INTO "ProducerProfile" ("userId","businessName",location) VALUES ($1,'Finca','Pruebas') RETURNING id,"approvalStatus"`,
          [user],
        )
      ).rows[0];
      await db.query(`INSERT INTO "Category" (code,label) VALUES ('test-fruta','Solo pruebas')`);
      await db.query(
        `INSERT INTO "Unit" (code,label,kind,"quantityScale") VALUES ('libra','Libra','weight',3),('saco','Saco','count',0)`,
      );
      async function product(overrides = {}) {
        const p = {
          price: '2.50',
          currency: 'DOP',
          stock: '1.125',
          unit: 'libra',
          scale: 3,
          ...overrides,
        };
        return db.query(
          `INSERT INTO "Product" ("producerId",name,description,price,currency,stock,"categoryCode","unitCode","quantityScale") VALUES ($1,'Producto','Prueba',$2,$3,$4,'test-fruta',$5,$6) RETURNING id,version`,
          [producer.id, p.price, p.currency, p.stock, p.unit, p.scale],
        );
      }
      await t.test('unicidad de correo y rollback real de cuenta/perfil', async () => {
        assert.equal(producer.approvalStatus, 'pending');
        await assert.rejects(
          db.query(
            `INSERT INTO "User" (name,"emailCanonical","passwordHash",role) VALUES ('Otro','test@example.com','hash','client')`,
          ),
          { code: '23505' },
        );
        await assert.rejects(
          db.query(
            `INSERT INTO "User" (name,"emailCanonical","passwordHash",role) VALUES ('Otro','UPPER@EXAMPLE.COM','hash','client')`,
          ),
          { code: '23514' },
        );
        await db.query('BEGIN');
        try {
          const second = (
            await db.query(
              `INSERT INTO "User" (name,"emailCanonical","passwordHash",role) VALUES ('Otro','rollback@example.com','hash','producer') RETURNING id`,
            )
          ).rows[0].id;
          await assert.rejects(
            db.query(
              `INSERT INTO "ProducerProfile" ("userId","businessName",location) VALUES ($1,'','Zona')`,
              [second],
            ),
            { code: '23514' },
          );
        } finally {
          await db.query('ROLLBACK');
        }
        assert.equal(
          (
            await db.query(
              `SELECT count(*)::int AS n FROM "User" WHERE "emailCanonical"='rollback@example.com'`,
            )
          ).rows[0].n,
          0,
        );
      });
      const saved = (await product()).rows[0];
      await t.test('CHECK de precio/DOP/stock/escala y FK compuesta', async () => {
        for (const invalid of [
          { price: '0' },
          { price: '-1' },
          { price: 'NaN' },
          { stock: '-1' },
          { stock: 'NaN' },
          { currency: 'USD' },
          { stock: '1.5', unit: 'saco', scale: 0 },
        ])
          await assert.rejects(product(invalid), { code: '23514' });
        await assert.rejects(product({ unit: 'saco', scale: 3 }), { code: '23503' });
        await assert.rejects(
          db.query(`UPDATE "Unit" SET "quantityScale"=0 WHERE code='libra'`),
          (e) => ['23514', '23503'].includes(e.code),
        );
        await product({ stock: '0', unit: 'saco', scale: 0 });
      });
      await t.test('versiones condicionales y baja lógica conservan filas', async () => {
        const first = await db.query(
          `UPDATE "Product" SET stock=2, version=version+1 WHERE id=$1 AND version=1`,
          [saved.id],
        );
        const stale = await db.query(
          `UPDATE "Product" SET stock=3, version=version+1 WHERE id=$1 AND version=1`,
          [saved.id],
        );
        assert.equal(first.rowCount, 1);
        assert.equal(stale.rowCount, 0);
        await db.query(
          `UPDATE "Product" SET "deletedAt"=now(),version=version+1 WHERE id=$1 AND version=2`,
          [saved.id],
        );
        assert.ok(
          (await db.query(`SELECT "deletedAt" FROM "Product" WHERE id=$1`, [saved.id])).rows[0]
            .deletedAt,
        );
        await assert.rejects(
          db.query('DELETE FROM "ProducerProfile" WHERE id=$1', [producer.id]),
          (error) => ['23001', '23503'].includes(error.code),
        );
      });
      await t.test('archivos, tokens y auditoría tienen restricciones persistidas', async () => {
        await assert.rejects(
          db.query(
            `INSERT INTO "MediaAsset" ("ownerUserId",purpose,state,"storageKey",mime,"sizeBytes",width,height) VALUES ($1,'product','ready','bad','text/html',10,1,1)`,
            [user],
          ),
          { code: '23514' },
        );
        await assert.rejects(
          db.query(
            `INSERT INTO "PasswordReset" ("userId","tokenHash","expiresAt") VALUES ($1,$2,now()-interval '1 minute')`,
            [user, 'a'.repeat(64)],
          ),
          { code: '23514' },
        );
        await assert.rejects(
          db.query(
            `INSERT INTO "Session" ("userId","tokenHash","absoluteExpiresAt") VALUES ($1,'plaintext',now()+interval '1 hour')`,
            [user],
          ),
          { code: '23514' },
        );
        await assert.rejects(
          db.query(
            `INSERT INTO "ModerationEvent" ("adminUserId",action,"beforeState","afterState") VALUES ($1,'hide','public','hidden')`,
            [user],
          ),
          { code: '23514' },
        );
        await assert.rejects(
          db.query(
            `INSERT INTO "ModerationEvent" ("adminUserId","productId",action,"beforeState","afterState") VALUES ($1,$2,'hide','public','hidden')`,
            [user, saved.id],
          ),
          { code: '23514' },
        );
      });
      await t.test(
        'posiciones y asociación única de imágenes mantienen referencias válidas',
        async () => {
          const asset = (
            await db.query(
              `INSERT INTO "MediaAsset" ("ownerUserId",purpose,state,"storageKey",mime,"sizeBytes",width,height) VALUES ($1,'product','ready','valid-image','image/webp',100,10,10) RETURNING id`,
              [user],
            )
          ).rows[0].id;
          await assert.rejects(
            db.query(
              `INSERT INTO "ProductImage" ("productId","mediaAssetId",position) VALUES ($1,$2,5)`,
              [saved.id, asset],
            ),
            { code: '23514' },
          );
          await db.query(
            `INSERT INTO "ProductImage" ("productId","mediaAssetId",position) VALUES ($1,$2,0)`,
            [saved.id, asset],
          );
          const other = (await product()).rows[0].id;
          await assert.rejects(
            db.query(
              `INSERT INTO "ProductImage" ("productId","mediaAssetId",position) VALUES ($1,$2,0)`,
              [other, asset],
            ),
            { code: '23505' },
          );
          await assert.rejects(db.query(`DELETE FROM "MediaAsset" WHERE id=$1`, [asset]), (error) =>
            ['23001', '23503'].includes(error.code),
          );
        },
      );
      await t.test('consumo condicional de reset no permite dos usos del mismo token', async () => {
        const reset = (
          await db.query(
            `INSERT INTO "PasswordReset" ("userId","tokenHash","expiresAt") VALUES ($1,$2,now()+interval '15 minutes') RETURNING id`,
            [user, 'b'.repeat(64)],
          )
        ).rows[0].id;
        const competitor = await connect('b0_empty');
        const consume = (connection) =>
          connection.query(
            `UPDATE "PasswordReset" SET "usedAt"=now() WHERE id=$1 AND "usedAt" IS NULL AND "revokedAt" IS NULL AND "expiresAt">now()`,
            [reset],
          );
        const result = await Promise.all([consume(db), consume(competitor)]);
        assert.equal(
          result.reduce((n, row) => n + row.rowCount, 0),
          1,
        );
      });
      await t.test(
        'cliente Prisma generado funciona con adaptador PostgreSQL y enums/modelos nuevos',
        async () => {
          const { PrismaClient } = require('../apps/api/dist/generated/prisma/client.js');
          const { PrismaPg } = require('@prisma/adapter-pg');
          const client = new PrismaClient({
            adapter: new PrismaPg({ connectionString: urlFor('b0_empty') }),
          });
          try {
            assert.equal(await client.developmentMarker.count(), 0);
            const row = await client.producerProfile.findUniqueOrThrow({
              where: { id: producer.id },
              include: { user: true },
            });
            assert.equal(row.approvalStatus, 'pending');
            assert.equal(row.user.id, user);
            assert.equal(
              (
                await client.product.findUniqueOrThrow({ where: { id: saved.id } })
              ).stock.toString(),
              '2',
            );
          } finally {
            await client.$disconnect();
          }
        },
      );
      // Initial SQL fixture is copied, not rewritten; no seed is applied to development.
      assert.equal(
        await readFile(join(staging, initial, 'migration.sql'), 'utf8'),
        await readFile(join(migrationRoot, initial, 'migration.sql'), 'utf8'),
      );
    } finally {
      for (const connection of connections) await connection.end();
      if (started || initialized) await pg.stop();
      const target = resolve(sandbox);
      if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('agroconecta-b0-'))
        throw new Error('Unsafe temporary cleanup target');
      await rm(target, { recursive: true, force: true });
    }
  },
);
