import 'dotenv/config';
import { FirestoreStore } from './store';
import { syncFireCatalog } from './catalog';
async function main() {
  const store = new FirestoreStore();
  try {
    console.log(JSON.stringify(await syncFireCatalog(store)));
  } finally {
    await store.onApplicationShutdown();
  }
}
main().catch(() => {
  console.error('No se pudo sincronizar el catálogo Firestore');
  process.exitCode = 1;
});
