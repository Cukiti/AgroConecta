export const marketplaceTables = [
  'users',
  'emails',
  'profiles',
  'sessions',
  'resets',
  'products',
  'carts',
  'orders',
  'orderMessages',
  'productReviews',
  'notifications',
  'wholesaleQuotes',
  'deliverySettings',
  'checkoutAttempts',
  'checkoutReservations',
  'inboxCursors',
  'favorites',
  'media',
  'categories',
  'units',
  'moderation',
] as const;

export type Table = (typeof marketplaceTables)[number];
export type Entity = { id: string };
export type Filters = Array<[string, unknown]>;

export const documentKey = (table: Table, id: string) => {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) throw new Error('Invalid document identifier');
  return `${table}/${id}`;
};

export interface UnitOfWork {
  get<T extends Entity>(table: Table, id: string): Promise<T | null>;
  prefetch(table: Table, ids: readonly string[]): Promise<void>;
  list<T extends Entity>(table: Table, filters?: Filters): Promise<T[]>;
  put<T extends Entity>(table: Table, value: T): void;
}

export abstract class MarketplaceStore {
  abstract readonly provider: 'firestore' | 'supabase';
  abstract ping(): Promise<void>;
  abstract expiredMediaIds(now: number): Promise<string[]>;
  abstract run<T>(operation: (tx: UnitOfWork) => Promise<T>): Promise<T>;
}

export const usesMarketplaceStore = () =>
  process.env.DATABASE_PROVIDER === 'firestore' || process.env.DATABASE_PROVIDER === 'supabase';
