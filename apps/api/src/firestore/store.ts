import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { initializeApp, getApps, deleteApp, type App } from 'firebase-admin/app';
import {
  getFirestore,
  type Firestore,
  type Transaction,
  type DocumentData,
  type Query,
} from 'firebase-admin/firestore';
import {
  documentKey as key,
  MarketplaceStore,
  type Entity,
  type Filters,
  type Table,
  type UnitOfWork,
} from './marketplace-store';
/** Queue writes until all reads finish, as required by Firestore transactions. */
class FirestoreUnitOfWork implements UnitOfWork {
  private readonly documents = new Map<string, Entity | null>();
  private readonly writes = new Map<string, Entity>();
  constructor(
    private readonly db: Firestore,
    private readonly tx: Transaction,
  ) {}
  async get<T extends Entity>(table: Table, id: string): Promise<T | null> {
    const path = key(table, id);
    if (!this.documents.has(path)) {
      const row = await this.tx.get(this.db.doc(path));
      this.documents.set(path, row.exists ? (row.data() as T) : null);
    }
    return this.documents.get(path) as T | null;
  }
  async prefetch(table: Table, ids: readonly string[]) {
    const paths = [...new Set(ids.map((id) => key(table, id)))].filter((path) => !this.documents.has(path));
    for (let offset = 0; offset < paths.length; offset += 250) {
      const refs = paths.slice(offset, offset + 250).map((path) => this.db.doc(path));
      const rows = await this.tx.getAll(...refs);
      for (const row of rows) this.documents.set(row.ref.path, row.exists ? (row.data() as Entity) : null);
    }
  }
  async list<T extends Entity>(table: Table, filters: Filters = []): Promise<T[]> {
    let query = this.db.collection(table) as Query<DocumentData>;
    for (const [field, value] of filters) query = query.where(field, '==', value);
    const rows = await this.tx.get(query);
    const result = new Map<string, T>();
    for (const row of rows.docs) {
      const path = key(table, row.id);
      if (!this.documents.has(path)) this.documents.set(path, row.data() as T);
      result.set(row.id, this.documents.get(path) as T);
    }
    for (const [path, row] of this.writes)
      if (
        path.startsWith(`${table}/`) &&
        filters.every(
          ([field, value]) => (row as unknown as Record<string, unknown>)[field] === value,
        )
      )
        result.set(row.id, row as T);
    return [...result.values()].filter((row) =>
      filters.every(
        ([field, value]) => (row as unknown as Record<string, unknown>)[field] === value,
      ),
    );
  }
  put<T extends Entity>(table: Table, value: T) {
    const path = key(table, value.id);
    this.documents.set(path, value);
    this.writes.set(path, value);
  }
  commit() {
    for (const [path, value] of this.writes) this.tx.set(this.db.doc(path), value);
  }
}
@Injectable()
export class FirestoreStore extends MarketplaceStore implements OnApplicationShutdown {
  readonly provider = 'firestore';
  private readonly app: App;
  readonly projectId = process.env.FIREBASE_PROJECT_ID ?? process.env.GCLOUD_PROJECT;
  readonly db: Firestore;
  constructor() {
    super();
    if (!this.projectId) throw new Error('FIREBASE_PROJECT_ID is required');
    if (
      process.env.NODE_ENV === 'production' &&
      (process.env.FIRESTORE_EMULATOR_HOST || process.env.STORAGE_EMULATOR_HOST)
    )
      throw new Error('Emulators are not allowed in production');
    const app =
      getApps().find((app) => app.name === 'agroconecta-server') ??
      initializeApp(
        { projectId: this.projectId, storageBucket: process.env.FIREBASE_STORAGE_BUCKET },
        'agroconecta-server',
      );
    if (app.options.projectId !== this.projectId) throw new Error('Firebase app project mismatch');
    this.app = app;
    this.db = getFirestore(app);
    this.db.settings({ ignoreUndefinedProperties: true });
  }
  async ping() {
    await this.db.collection('categories').limit(1).get();
  }
  async expiredMediaIds(now: number) {
    const rows = await this.db
      .collection('media')
      .where('expiresAt', '<=', now)
      .orderBy('expiresAt')
      .limit(100)
      .get();
    return rows.docs.map((row) => row.id);
  }
  run<T>(operation: (tx: UnitOfWork) => Promise<T>) {
    return this.db.runTransaction(async (transaction) => {
      const tx = new FirestoreUnitOfWork(this.db, transaction);
      const result = await operation(tx);
      tx.commit();
      return result;
    });
  }
  async onApplicationShutdown() {
    await this.db.terminate();
    await deleteApp(this.app);
  }
}
