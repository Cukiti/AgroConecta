import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, join, isAbsolute } from 'node:path';
import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import sharp, { type OutputInfo } from 'sharp';
import { uuidSchema } from '@agroconecta/contracts';
import { AUTH_SETTINGS, AuthClock, type AuthSettings } from '../auth/auth.settings';
import { AuthRateLimiter } from '../auth/auth-rate-limiter';
import { AuthError } from '../auth/auth.error';
import type { AuthContext } from '../auth/auth.service';
import type { AuthRequest } from '../auth/auth.guards';
import { PrismaService } from '../prisma.service';
import { ProducersService } from './producers.service';

@Injectable()
export class UploadOriginGuard implements CanActivate {
  private active = 0;
  constructor(
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettings,
    private readonly limiter: AuthRateLimiter,
  ) {}
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest & { uploadUserId?: string }>();
    if (request.headers.origin !== this.settings.webOrigin) throw new AuthError('FORBIDDEN', 403);
    if (!request.headers['content-type']?.startsWith('multipart/form-data;'))
      throw new AuthError('UNSUPPORTED_MEDIA', 415);
    this.limiter.check(`profile-upload:${request.ip}`, 20);
    this.limiter.check(`profile-upload-user:${request.uploadUserId ?? request.auth!.user.id}`, 20);
    if (this.active >= 4) throw new AuthError('RATE_LIMITED', 429, 1);
    this.active++;
    let released = false;
    const release = () => {
      if (!released) {
        this.active--;
        released = true;
      }
    };
    const response = context.switchToHttp().getResponse();
    response.once('finish', release);
    response.once('close', release);
    return true;
  }
}

@Injectable()
export class ProfileMediaService {
  private readonly root = resolve(
    process.env.MEDIA_DIRECTORY ?? join(process.cwd(), '.local', 'media'),
  );
  constructor(
    private readonly db: PrismaService,
    private readonly profiles: ProducersService,
    private readonly clock: AuthClock = new AuthClock(),
  ) {
    if (
      process.env.NODE_ENV === 'production' &&
      (!process.env.MEDIA_DIRECTORY || !isAbsolute(process.env.MEDIA_DIRECTORY))
    )
      throw new Error('Producción requiere MEDIA_DIRECTORY privado y absoluto');
  }
  private path(key: string, variant: 'full' | 'thumbnail') {
    if (!uuidSchema.safeParse(key).success) throw new AuthError('NOT_FOUND', 404);
    return join(this.root, `${key}-${variant}.webp`);
  }
  async upload(
    context: AuthContext,
    file?: Express.Multer.File,
    purpose: 'profile' | 'product' = 'profile',
  ) {
    if (!file || !file.buffer.length) throw new AuthError('VALIDATION_ERROR', 400);
    const b = file.buffer;
    const signature =
      b.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP');
    if (!signature) throw new AuthError('UNSUPPORTED_MEDIA', 415);
    let full: { data: Buffer; info: OutputInfo };
    let thumbnail: Buffer;
    try {
      const image = sharp(b, { limitInputPixels: 20_000_000, failOn: 'warning' });
      const metadata = await image.metadata();
      if (
        !['jpeg', 'png', 'webp'].includes(metadata.format ?? '') ||
        (metadata.pages ?? 1) !== 1 ||
        !metadata.width ||
        !metadata.height ||
        metadata.width > 10000 ||
        metadata.height > 10000
      )
        throw new Error('Invalid raster');
      full = await image
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      thumbnail = await sharp(full.data)
        .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
        .webp()
        .toBuffer();
    } catch {
      throw new AuthError('UNSUPPORTED_MEDIA', 415);
    }
    const key = randomUUID();
    const created: string[] = [];
    try {
      await mkdir(this.root, { recursive: true });
      for (const [variant, bytes] of [
        ['full', full.data],
        ['thumbnail', thumbnail],
      ] as const) {
        const path = this.path(key, variant);
        await writeFile(path, bytes, { flag: 'wx' });
        created.push(path);
      }
      const asset = await this.db.$transaction(async (tx) => {
        await this.profiles.actor(tx, context, 'producer', true);
        return tx.mediaAsset.create({
          data: {
            ownerUserId: context.user.id,
            purpose,
            state: 'ready',
            storageKey: key,
            mime: 'image/webp',
            sizeBytes: full.data.length,
            width: full.info.width,
            height: full.info.height,
            expiresAt: new Date(this.clock.now().getTime() + 24 * 60 * 60_000),
          },
        });
      });
      return { data: { id: asset.id, state: asset.state, purpose: asset.purpose } };
    } catch (error) {
      // Only files generated by this request; no recursive or historical cleanup.
      await Promise.allSettled(created.map((path) => unlink(path)));
      throw error;
    }
  }
  async read(id: string, variant: 'full' | 'thumbnail', context?: AuthContext) {
    const asset = await this.db.mediaAsset.findUnique({
      where: { id },
      include: {
        profilePhoto: { include: { user: true } },
        productImage: {
          include: { product: { include: { producer: { include: { user: true } } } } },
        },
      },
    });
    if (!asset || asset.state !== 'ready') throw new AuthError('NOT_FOUND', 404);
    const publicPhoto =
      asset.profilePhoto?.approvalStatus === 'approved' &&
      asset.profilePhoto.user.active &&
      asset.profilePhoto.user.role === 'producer';
    const product = asset.productImage?.product;
    const publicProduct =
      product &&
      !product.hiddenAt &&
      !product.deletedAt &&
      product.producer.approvalStatus === 'approved' &&
      product.producer.user.active &&
      product.producer.user.role === 'producer';
    const publicAsset = asset.purpose === 'profile' ? publicPhoto : publicProduct;
    if (!publicAsset && context?.user.id !== asset.ownerUserId && context?.user.role !== 'admin')
      throw new AuthError('NOT_FOUND', 404);
    try {
      return await readFile(this.path(asset.storageKey, variant));
    } catch {
      throw new AuthError('NOT_FOUND', 404);
    }
  }
}
