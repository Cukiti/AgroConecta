import 'dotenv/config';
import { parseStrictJson } from '@agroconecta/contracts';
import { PrismaService } from '../prisma.service';
import { adminInputSchema, provisionAdmin } from './provision-admin';
import { FirestoreStore } from '../firestore/store';
import { provisionFireAdmin } from '../firestore/provision-admin';
import { usesMarketplaceStore } from '../firestore/marketplace-store';
import { SupabaseStore } from '../firestore/supabase-store';

async function main() {
  if (process.stdin.isTTY)
    throw new Error('Se requiere JSON por stdin; no pases contraseñas por argumentos.');
  let source = '';
  for await (const chunk of process.stdin) {
    source += chunk.toString();
    if (Buffer.byteLength(source) > 8192) throw new Error('Entrada excesiva');
  }
  const input = adminInputSchema.parse(parseStrictJson(source));
  if (usesMarketplaceStore()) {
    const store =
      process.env.DATABASE_PROVIDER === 'supabase' ? new SupabaseStore() : new FirestoreStore();
    try {
      if (store instanceof SupabaseStore) await store.onModuleInit();
      console.log(
        JSON.stringify({
          message: 'Administrador creado',
          ...(await provisionFireAdmin(store, input)),
        }),
      );
    } finally {
      await store.onApplicationShutdown();
    }
    return;
  }
  const prisma = new PrismaService();
  try {
    const user = await provisionAdmin(prisma, input);
    console.log(JSON.stringify({ message: 'Administrador creado', id: user.id, role: user.role }));
  } finally {
    await prisma.$disconnect();
  }
}
main().catch(() => {
  console.error(
    'No se creó el administrador. Revisa los datos, unicidad del correo y la base configurada.',
  );
  process.exitCode = 1;
});
