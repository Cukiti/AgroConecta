import { Injectable } from '@nestjs/common';
import {
  toProducerPrivate,
  toAdminProducer,
  toAdminUser,
  adminOverviewSchema,
  paginationMeta,
  type ProfileUpdateInput,
  type ProducerStatusInput,
  type AdminUserQuery,
  type AdminProducerQuery,
} from '@agroconecta/contracts';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma.service';
import { AuthClock, AUTH_POLICY } from '../auth/auth.settings';
import type { AuthContext } from '../auth/auth.service';
import { AuthError } from '../auth/auth.error';

const include = { photo: true, user: true } as const;
@Injectable()
export class ProducersService {
  constructor(
    private readonly db: PrismaService,
    private readonly clock: AuthClock,
  ) {}

  async actor(
    tx: Prisma.TransactionClient,
    context: AuthContext,
    role: 'producer' | 'admin',
    write = false,
  ) {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${context.user.id}::uuid FOR UPDATE`;
    const user = await tx.user.findUniqueOrThrow({
      where: { id: context.user.id },
      include: { producerProfile: true },
    });
    const session = await tx.session.findUnique({ where: { id: context.session.id } });
    const now = this.clock.now();
    if (
      !user.active ||
      !session ||
      session.revokedAt ||
      session.credentialVersion !== user.credentialVersion ||
      session.absoluteExpiresAt <= now ||
      session.lastUserActivityAt.getTime() + AUTH_POLICY.idleMs <= now.getTime()
    )
      throw new AuthError('UNAUTHENTICATED', 401);
    if (user.role !== role) throw new AuthError('FORBIDDEN', 403);
    if (
      write &&
      role === 'producer' &&
      !['pending', 'approved'].includes(user.producerProfile?.approvalStatus ?? '')
    )
      throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
    return user;
  }
  async own(userId: string) {
    const row = await this.db.producerProfile.findUnique({ where: { userId }, include });
    if (!row) throw new AuthError('NOT_FOUND', 404);
    return { data: toProducerPrivate(row) };
  }
  async update(context: AuthContext, input: ProfileUpdateInput) {
    return this.db.$transaction(async (tx) => {
      await this.actor(tx, context, 'producer', true);
      const profile = await tx.producerProfile.findUniqueOrThrow({
        where: { userId: context.user.id },
      });
      if (profile.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (input.photoAssetId) {
        const photo = await tx.mediaAsset.findUnique({
          where: { id: input.photoAssetId },
          include: { profilePhoto: true, productImage: true },
        });
        if (
          !photo ||
          photo.ownerUserId !== context.user.id ||
          photo.purpose !== 'profile' ||
          photo.state !== 'ready' ||
          photo.productImage ||
          (photo.profilePhoto && photo.profilePhoto.id !== profile.id) ||
          (photo.expiresAt && photo.expiresAt <= this.clock.now())
        )
          throw new AuthError('NOT_FOUND', 404);
      }
      const { version, ...fields } = input;
      const changed = await tx.producerProfile.updateMany({
        where: { id: profile.id, version },
        data: { ...fields, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new AuthError('VERSION_CONFLICT', 409);
      if (
        input.photoAssetId !== undefined &&
        profile.photoAssetId &&
        profile.photoAssetId !== input.photoAssetId
      )
        await tx.mediaAsset.update({
          where: { id: profile.photoAssetId },
          data: { expiresAt: new Date(this.clock.now().getTime() + 24 * 60 * 60_000) },
        });
      if (input.photoAssetId)
        await tx.mediaAsset.update({
          where: { id: input.photoAssetId },
          data: { expiresAt: null },
        });
      return {
        data: toProducerPrivate(
          await tx.producerProfile.findUniqueOrThrow({ where: { id: profile.id }, include }),
        ),
      };
    });
  }
  async overview() {
    const cutoff = new Date(this.clock.now().getTime() - 7 * 24 * 60 * 60 * 1000);
    return this.db.$transaction(async (tx) => {
      const groups = await tx.producerProfile.groupBy({ by: ['approvalStatus'], _count: true });
      const producers = { pending: 0, approved: 0, rejected: 0, suspended: 0 };
      for (const group of groups) producers[group.approvalStatus] = group._count;
      const activeProducers = await tx.producerProfile.count({ where: { approvalStatus: 'approved', user: { active: true, role: 'producer' } } });
      const hiddenProducts = await tx.product.count({ where: { hiddenAt: { not: null }, deletedAt: null } });
      const newUsers = await tx.user.count({ where: { createdAt: { gte: cutoff } } });
      return { data: adminOverviewSchema.parse({ producers, activeProducers, hiddenProducts, newUsers }) };
    }, { isolationLevel: 'RepeatableRead' });
  }
  async users(query: AdminUserQuery) {
    const where: Prisma.UserWhereInput = { role: query.role, active: query.active };
    if (query.q) where.OR = [
      { name: { contains: query.q, mode: 'insensitive' } },
      { emailCanonical: { contains: query.q, mode: 'insensitive' } },
    ];
    return this.db.$transaction(
      async (tx) => {
        const total = await tx.user.count({ where });
        const offset = (query.page - 1) * query.pageSize;
        if (offset >= total)
          return { data: [], meta: paginationMeta(query.page, query.pageSize, total) };
        const rows = await tx.user.findMany({
          where,
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: { producerProfile: true },
        });
        return {
          data: rows.map(toAdminUser),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async list(query: AdminProducerQuery) {
    return this.db.$transaction(
      async (tx) => {
        const where = query.status ? { approvalStatus: query.status } : {};
        const total = await tx.producerProfile.count({ where });
        const offset = (query.page - 1) * query.pageSize;
        if (offset >= total)
          return { data: [], meta: paginationMeta(query.page, query.pageSize, total) };
        const rows = await tx.producerProfile.findMany({
          where,
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
          orderBy: [{ businessName: 'asc' }, { id: 'asc' }],
          include,
        });
        return {
          data: rows.map((row) => toAdminProducer(row, row.user.name)),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(id: string) {
    const row = await this.db.producerProfile.findUnique({ where: { id }, include });
    if (!row) throw new AuthError('NOT_FOUND', 404);
    return { data: toAdminProducer(row, row.user.name) };
  }
  async moderate(context: AuthContext, id: string, input: ProducerStatusInput) {
    return this.db.$transaction(async (tx) => {
      await this.actor(tx, context, 'admin');
      const target = await tx.producerProfile.findUnique({ where: { id } });
      if (!target) throw new AuthError('NOT_FOUND', 404);
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${target.userId}::uuid FOR UPDATE`;
      const current = await tx.producerProfile.findUniqueOrThrow({ where: { id } });
      if (current.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      // Reactivation remains a product proposal; B3 exposes only the agreed transitions.
      const allowed =
        (current.approvalStatus === 'pending' && ['approved', 'rejected'].includes(input.status)) ||
        (current.approvalStatus === 'approved' && input.status === 'suspended');
      if (!allowed) throw new AuthError('INVALID_TRANSITION', 409);
      const action =
        input.status === 'approved'
          ? 'approve'
          : input.status === 'rejected'
            ? 'reject'
            : 'suspend';
      await tx.producerProfile.update({
        where: { id },
        data: { approvalStatus: input.status, version: { increment: 1 } },
      });
      await tx.moderationEvent.create({
        data: {
          adminUserId: context.user.id,
          producerId: id,
          action,
          beforeState: current.approvalStatus,
          afterState: input.status,
          reason: input.reason ?? null,
        },
      });
      const updated = await tx.producerProfile.findUniqueOrThrow({ where: { id }, include });
      return { data: toAdminProducer(updated, updated.user.name) };
    });
  }
}
