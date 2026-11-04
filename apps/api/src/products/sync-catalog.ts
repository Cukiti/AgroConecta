import 'dotenv/config';
import { PrismaService } from '../prisma.service';
import { syncInitialCatalog } from './initial-catalog';
async function main() {
  const db = new PrismaService();
  try {
    console.log(JSON.stringify(await syncInitialCatalog(db)));
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  console.error('No se pudo cargar el catálogo; revisa conexión y compatibilidad de unidades.');
  process.exitCode = 1;
});
