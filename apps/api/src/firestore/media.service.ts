import { Injectable, type OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { getStorage } from 'firebase-admin/storage';
import { getApp } from 'firebase-admin/app';
import sharp from 'sharp';
import { uuidSchema } from '@agroconecta/contracts';
import { FireAuth } from './auth.service';
import type { Context, Media, Order, OrderMessage, Profile, Product, User } from './models';
import { AuthError } from '../auth/auth.error';
import { mediaName, SupabaseMedia } from './supabase-media';
@Injectable()
export class FireMedia implements OnModuleInit {
  private readonly local = process.env.FIREBASE_MEDIA_LOCAL_DIRECTORY
    ? resolve(process.env.FIREBASE_MEDIA_LOCAL_DIRECTORY)
    : null;
  private readonly supabase: SupabaseMedia | undefined;
  constructor(private readonly auth: FireAuth) {
    if (process.env.NODE_ENV === 'production' && this.local)
      throw new Error('Local media storage is not allowed in production');
    if (this.local) return;
    if (this.auth.store.provider === 'supabase') this.supabase = new SupabaseMedia();
    else if (!process.env.FIREBASE_STORAGE_BUCKET)
      throw new Error('FIREBASE_STORAGE_BUCKET is required');
  }
  async onModuleInit() {
    await this.supabase?.verifyPrivateBucket();
  }
  private path(key: string, variant: 'full' | 'thumbnail') {
    if (!uuidSchema.safeParse(key).success) throw new AuthError('NOT_FOUND', 404);
    return mediaName(key, variant);
  }
  private async save(name: string, bytes: Buffer) {
    if (this.local) {
      await mkdir(this.local, { recursive: true });
      await writeFile(join(this.local, name), bytes, { flag: 'wx' });
    } else if (this.supabase) await this.supabase.save(name, bytes);
    else
      await getStorage(getApp('agroconecta-server'))
        .bucket()
        .file(`private-media/${name}`)
        .save(bytes, {
          resumable: false,
          metadata: { contentType: 'image/webp', cacheControl: 'private,no-store' },
          preconditionOpts: { ifGenerationMatch: 0 },
        });
  }
  private async erase(name: string) {
    if (this.local)
      await unlink(join(this.local, name)).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
    else if (this.supabase) await this.supabase.erase(name);
    else
      await getStorage(getApp('agroconecta-server'))
        .bucket()
        .file(`private-media/${name}`)
        .delete({ ignoreNotFound: true });
  }
  /** Bounded batch. Association and expiry are rechecked atomically before deletion. */
  async cleanup(apply = false) {
    const mediaIds = await this.auth.store.expiredMediaIds(this.auth.now());
    let eligible = 0,
      deleted = 0;
    for (const id of mediaIds) {
      const media = await this.auth.store.run(async (tx) => {
        const row = await tx.get<Media>('media', id);
        if (
          !row ||
          row.association !== null ||
          row.expiresAt === null ||
          row.expiresAt > this.auth.now()
        )
          return null;
        if (apply) tx.put('media', { ...row, state: 'failed' });
        return row;
      });
      if (!media) continue;
      eligible++;
      if (apply) {
        await this.erase(this.path(media.storageKey, 'full'));
        await this.erase(this.path(media.storageKey, 'thumbnail'));
        // Tombstone cannot be attached because its state is failed. Stop rescanning it.
        await this.auth.store.run(async (tx) => {
          const row = await tx.get<Media>('media', media.id);
          if (row?.state === 'failed' && row.association === null)
            tx.put('media', { ...row, expiresAt: null });
        });
        deleted++;
      }
    }
    return { apply, eligible, deleted };
  }
  async upload(
    context: Context,
    file: Express.Multer.File | undefined,
    purpose: Media['purpose'],
    orderId?: string,
  ) {
    if (!file?.buffer.length) throw new AuthError('VALIDATION_ERROR', 400);
    const b = file.buffer;
    if (!(
      b.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP')
    ))
      throw new AuthError('UNSUPPORTED_MEDIA', 415);
    let full: Buffer;
    let width: number, height: number;
    let thumbnail: Buffer;
    try {
      const image = sharp(b, { limitInputPixels: 20000000, failOn: 'warning' }),
        metadata = await image.metadata();
      if (
        !['jpeg', 'png', 'webp'].includes(metadata.format ?? '') ||
        (metadata.pages ?? 1) !== 1 ||
        !metadata.width ||
        !metadata.height ||
        metadata.width > 10000 ||
        metadata.height > 10000
      )
        throw new Error();
      const result = await image
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      full = result.data;
      width = result.info.width;
      height = result.info.height;
      thumbnail = await sharp(full)
        .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
        .webp()
        .toBuffer();
    } catch {
      throw new AuthError('UNSUPPORTED_MEDIA', 415);
    }
    const key = randomUUID(),
      created: string[] = [];
    try {
      for (const [variant, bytes] of [
        ['full', full],
        ['thumbnail', thumbnail],
      ] as const) {
        const name = this.path(key, variant);
        await this.save(name, bytes);
        created.push(name);
      }
      const id = randomUUID();
      await this.auth.store.run(async (tx) => {
        const role = purpose === 'order_message' ? context.user.role : 'producer';
        if (purpose === 'order_message' && role !== 'client' && role !== 'producer')
          throw new AuthError('FORBIDDEN', 403);
        await this.auth.actor(tx, context, role, true);
        tx.put<Media>('media', {
          id,
          ownerUserId: context.user.id,
          purpose,
          ...(orderId ? { orderId } : {}),
          state: 'ready',
          storageKey: key,
          mime: 'image/webp',
          sizeBytes: full.length,
          width,
          height,
          createdAt: this.auth.now(),
          expiresAt: this.auth.now() + 24 * 60 * 60000,
          association: null,
        });
      });
      return { data: { id, purpose, state: 'ready' } };
    } catch (error) {
      await Promise.allSettled(created.map((name) => this.erase(name)));
      throw error;
    }
  }
  async read(id: string, variant: 'full' | 'thumbnail', context?: Context) {
    const key = await this.auth.store.run(async (tx) => {
      const media = await tx.get<Media>('media', id);
      if (!media || media.state !== 'ready') throw new AuthError('NOT_FOUND', 404);
      if (media.purpose === 'order_message') {
        if (!context) throw new AuthError('NOT_FOUND', 404);
        const actor = await this.auth.actor(tx, context);
        if (!media.association && media.ownerUserId === actor.user.id) return media.storageKey;
        const message = media.association?.kind === 'order_message'
          ? await tx.get<OrderMessage>('orderMessages', media.association.id)
          : null;
        const order = message?.imageId === id ? await tx.get<Order>('orders', message.orderId) : null;
        if (order && (order.customerId === actor.user.id || order.producerId === actor.profile?.id))
          return media.storageKey;
        throw new AuthError('NOT_FOUND', 404);
      }
      let visible = false;
      let profile: Profile | null = null;
      if (media.purpose === 'profile' && media.association?.kind === 'profile') {
        const candidate = await tx.get<Profile>('profiles', media.association.id);
        if (candidate?.photoAssetId === media.id) profile = candidate;
      }
      if (media.purpose === 'product' && media.association?.kind === 'product') {
        const p = await tx.get<Product>('products', media.association.id);
        if (p && p.hiddenAt === null && p.deletedAt === null && p.imageAssetIds.includes(media.id))
          profile = await tx.get<Profile>('profiles', p.producerId);
      }
      if (profile) {
        const user = await tx.get<User>('users', profile.userId);
        visible =
          profile.approvalStatus === 'approved' &&
          user?.active === true &&
          user.role === 'producer';
      }
      if (!visible) {
        if (!context) throw new AuthError('NOT_FOUND', 404);
        const actor = await this.auth.actor(tx, context);
        if (actor.user.id !== media.ownerUserId && actor.user.role !== 'admin')
          throw new AuthError('NOT_FOUND', 404);
      }
      return media.storageKey;
    });
    try {
      const name = this.path(key, variant);
      if (this.local) return await readFile(join(this.local, name));
      if (this.supabase) return await this.supabase.read(name);
      const [bytes] = await getStorage(getApp('agroconecta-server'))
        .bucket()
        .file(`private-media/${name}`)
        .download();
      return bytes;
    } catch {
      throw new AuthError('NOT_FOUND', 404);
    }
  }
}
