import 'dotenv/config';
import { isAbsolute, join } from 'node:path';
import { PrismaService } from '../prisma.service';
import { cleanupMedia } from './media-cleanup';
async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--apply') || args.length > 1)
    throw new Error('Argumentos inválidos');
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.MEDIA_DIRECTORY || !isAbsolute(process.env.MEDIA_DIRECTORY))
  )
    throw new Error('Configura directorio privado absoluto');
  const db = new PrismaService();
  try {
    const result = await cleanupMedia(
      db,
      process.env.MEDIA_DIRECTORY ?? join(process.cwd(), '.local', 'media'),
      args.includes('--apply'),
    );
    console.log(JSON.stringify(result));
    if (result.errors) process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  console.error(
    'Limpieza incompleta: revisa configuración y permisos; no se recorren directorios ni se borran filas.',
  );
  process.exitCode = 1;
});
