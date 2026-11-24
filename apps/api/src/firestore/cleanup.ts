import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { FirestoreModule } from './firestore.module';
import { FireMedia } from './media.service';
async function main() {
  if (process.argv.slice(2).some((x) => x !== '--apply')) throw new Error('Solo se acepta --apply');
  const app = await NestFactory.createApplicationContext(FirestoreModule, { logger: false });
  try {
    console.log(JSON.stringify(await app.get(FireMedia).cleanup(process.argv.includes('--apply'))));
  } finally {
    await app.close();
  }
}
main().catch(() => {
  console.error('No se completó la limpieza de imágenes; puede reintentarse');
  process.exitCode = 1;
});
