import 'dotenv/config';
import { FirestoreStore } from './store';
import { SupabaseStore } from './supabase-store';
import { syncFireCatalog } from './catalog';
async function main() {
  const store =
    process.env.DATABASE_PROVIDER === 'supabase' ? new SupabaseStore() : new FirestoreStore();
  try {
    if (store instanceof SupabaseStore) await store.onModuleInit();
    console.log(JSON.stringify(await syncFireCatalog(store)));
  } finally {
    await store.onApplicationShutdown();
  }
}
main().catch(() => {
  console.error('No se pudo sincronizar el catálogo');
  process.exitCode = 1;
});
