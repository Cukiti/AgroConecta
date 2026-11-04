import { unlink } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { uuidSchema } from '@agroconecta/contracts';
import type { PrismaService } from '../prisma.service';

export async function cleanupMedia(
  db: PrismaService,
  directory: string,
  apply = false,
  now = new Date(),
) {
  const root = resolve(directory);
  const candidates = await db.mediaAsset.findMany({
    where: {
      expiresAt: { lte: now },
      state: { in: ['ready', 'failed'] },
      productImage: null,
      profilePhoto: null,
    },
    orderBy: { id: 'asc' },
    take: 100,
  });
  const result = {
    mode: apply ? 'apply' : 'dry-run',
    candidates: candidates.length,
    retired: 0,
    errors: 0,
  };
  for (const candidate of candidates) {
    if (!uuidSchema.safeParse(candidate.storageKey).success) {
      result.errors++;
      continue;
    }
    if (!apply) continue;
    const key = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${candidate.ownerUserId}::uuid FOR UPDATE`;
      const current = await tx.mediaAsset.findUnique({
        where: { id: candidate.id },
        include: { productImage: true, profilePhoto: true },
      });
      if (
        !current ||
        current.productImage ||
        current.profilePhoto ||
        !current.expiresAt ||
        current.expiresAt > now ||
        !['ready', 'failed'].includes(current.state) ||
        current.storageKey !== candidate.storageKey
      )
        return null;
      await tx.mediaAsset.update({ where: { id: current.id }, data: { state: 'failed' } });
      return current.storageKey;
    });
    if (!key) continue;
    let failed = false;
    for (const variant of ['full', 'thumbnail']) {
      const path = join(root, `${key}-${variant}.webp`);
      if (dirname(path) !== root) {
        failed = true;
        continue;
      }
      try {
        await unlink(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') failed = true;
      }
    }
    if (failed) result.errors++;
    else {
      // Keep the record for audit/FK history; completed tombstones need no further scans.
      await db.mediaAsset.update({ where: { id: candidate.id }, data: { expiresAt: null } });
      result.retired++;
    }
  }
  return result;
}
