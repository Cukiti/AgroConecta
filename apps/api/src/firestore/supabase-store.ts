import { Injectable, Logger, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { Pool, type PoolClient } from 'pg';
import { setTimeout as delay } from 'node:timers/promises';
import {
  documentKey,
  MarketplaceStore,
  type Entity,
  type Filters,
  type Table,
  type UnitOfWork,
} from './marketplace-store';

type DocumentRow = { collection: Table; id: string; data: Entity };

class PostgresUnitOfWork implements UnitOfWork {
  private readonly writes = new Map<string, DocumentRow>();
  private readonly prefetched = new Map<string, Entity | null>();

  constructor(private readonly client: PoolClient) {}

  async get<T extends Entity>(table: Table, id: string): Promise<T | null> {
    const key = documentKey(table, id);
    const pending = this.writes.get(key);
    if (pending) return pending.data as T;
    if (this.prefetched.has(key)) return this.prefetched.get(key) as T | null;

    const result = await this.client.query<{ data: T }>(
      'SELECT data FROM agroconecta.documents WHERE collection = $1 AND id = $2',
      [table, id],
    );
    return result.rows[0]?.data ?? null;
  }
  async prefetch(table: Table, ids: readonly string[]) {
    const missing = [...new Set(ids)].filter((id) => {
      const key = documentKey(table, id);
      return !this.writes.has(key) && !this.prefetched.has(key);
    });
    if (!missing.length) return;
    const result = await this.client.query<{ id: string; data: Entity }>(
      'SELECT id, data FROM agroconecta.documents WHERE collection = $1 AND id = ANY($2::text[])',
      [table, missing],
    );
    const rows = new Map(result.rows.map(({ id, data }) => [id, data]));
    for (const id of missing) this.prefetched.set(documentKey(table, id), rows.get(id) ?? null);
  }

  async list<T extends Entity>(table: Table, filters: Filters = []): Promise<T[]> {
    const result = await this.client.query<{ id: string; data: T }>(
      'SELECT id, data FROM agroconecta.documents WHERE collection = $1 AND data @> $2::jsonb ORDER BY id COLLATE "C"',
      [table, JSON.stringify(Object.fromEntries(filters))],
    );
    const rows = new Map(result.rows.map(({ id, data }) => [id, data]));
    for (const { collection, id, data } of this.writes.values()) {
      if (collection !== table) continue;
      if (filters.every(([field, value]) => (data as Record<string, unknown>)[field] === value))
        rows.set(id, data as T);
      else rows.delete(id);
    }
    return [...rows.values()];
  }

  put<T extends Entity>(table: Table, value: T) {
    this.writes.set(documentKey(table, value.id), { collection: table, id: value.id, data: value });
  }

  async flush() {
    const writes = [...this.writes.values()];
    for (let offset = 0; offset < writes.length; offset += 250) {
      await this.client.query(
        `INSERT INTO agroconecta.documents (collection, id, data)
         SELECT collection, id, data FROM jsonb_to_recordset($1::jsonb)
           AS input(collection text, id text, data jsonb)
         ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data`,
        [JSON.stringify(writes.slice(offset, offset + 250))],
      );
    }
  }
}

@Injectable()
export class SupabaseStore extends MarketplaceStore implements OnModuleInit, OnApplicationShutdown {
  readonly provider = 'supabase';
  private readonly pool: Pool;

  constructor() {
    super();
    const connection = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV === 'production' &&
      connection.searchParams.get('sslmode') !== 'verify-full'
    )
      throw new Error('Supabase production requires DATABASE_URL with sslmode=verify-full');
    const ca = process.env.SUPABASE_DB_CA;
    if (ca) connection.searchParams.delete('sslmode');
    this.pool = new Pool({
      connectionString: connection.href,
      ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
      max: 4,
      connectionTimeoutMillis: 5_000,
      statement_timeout: 12_000,
    });
    this.pool.on('error', () =>
      new Logger(SupabaseStore.name).warn('PostgreSQL idle connection lost'),
    );
  }

  async onModuleInit() {
    const ready = await this.pool.query(
      "SELECT to_regclass('agroconecta.documents') AS table_name",
    );
    if (ready.rows[0].table_name) return;
    await this.transaction('BEGIN', async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(274065312)');
      await client.query(`
        CREATE SCHEMA IF NOT EXISTS agroconecta;
        REVOKE ALL ON SCHEMA agroconecta FROM PUBLIC;
        CREATE TABLE IF NOT EXISTS agroconecta.documents (
          collection text NOT NULL,
          id text NOT NULL,
          data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data->>'id' = id),
          PRIMARY KEY (collection, id)
        );
        ALTER TABLE agroconecta.documents ENABLE ROW LEVEL SECURITY;
        CREATE INDEX IF NOT EXISTS documents_data_search
          ON agroconecta.documents USING gin (data jsonb_path_ops);
        CREATE INDEX IF NOT EXISTS documents_media_expiry
          ON agroconecta.documents (((data->>'expiresAt')::bigint))
          WHERE collection = 'media' AND jsonb_typeof(data->'expiresAt') = 'number';
      `);
    });
  }

  async ping() {
    await this.pool.query('SELECT id FROM agroconecta.documents LIMIT 1');
  }

  async expiredMediaIds(now: number) {
    const result = await this.pool.query<{ id: string }>(
      `SELECT id FROM agroconecta.documents
       WHERE collection = 'media' AND jsonb_typeof(data->'expiresAt') = 'number'
         AND (data->>'expiresAt')::bigint <= $1
       ORDER BY (data->>'expiresAt')::bigint, id LIMIT 100`,
      [now],
    );
    return result.rows.map(({ id }) => id);
  }

  private async transaction<T>(begin: string, operation: (client: PoolClient) => Promise<T>) {
    const client = await this.pool.connect();
    let discard: Error | undefined;
    try {
      await client.query(begin);
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        discard = new Error('Unable to roll back PostgreSQL transaction');
      }
      throw error;
    } finally {
      client.release(discard);
    }
  }

  async run<T>(operation: (tx: UnitOfWork) => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.transaction('BEGIN ISOLATION LEVEL SERIALIZABLE', async (client) => {
          const tx = new PostgresUnitOfWork(client);
          const result = await operation(tx);
          await tx.flush();
          return result;
        });
      } catch (error) {
        const code = (error as { code?: string })?.code;
        if (attempt === 5 || (code !== '40001' && code !== '40P01')) throw error;
        await delay(attempt * 15 + Math.random() * 15);
      }
    }
  }

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
