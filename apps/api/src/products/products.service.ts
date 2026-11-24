import { BadRequestException, Injectable } from '@nestjs/common';
import {
  toProductPrivate,
  paginationMeta,
  validateQuantityForScale,
  type ProductCreateInput,
  type ProductUpdateInput,
  type PaginationQuery,
  type AdminProductQuery,
  type ProductVisibilityInput,
  type ProducerListingInput,
} from '@agroconecta/contracts';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma.service';
import { ProducersService } from '../producers/producers.service';
import { AuthClock } from '../auth/auth.settings';
import { AuthError } from '../auth/auth.error';
import type { AuthContext } from '../auth/auth.service';

const include = {
  unit: true,
  category: true,
  images: { include: { media: true }, orderBy: { position: 'asc' as const } },
  producer: { include: { user: true } },
} as const;
@Injectable()
export class ProductsService {
  constructor(
    private readonly db: PrismaService,
    private readonly profiles: ProducersService,
    private readonly clock: AuthClock,
  ) {}
  private invalid(field: string) {
    return new BadRequestException({
      code: 'VALIDATION_ERROR',
      fieldErrors: { [field]: ['Valor no permitido para la selección actual'] },
    });
  }
  private quantity(value: string, scale: number) {
    try {
      return validateQuantityForScale(value, scale as 0 | 3);
    } catch {
      throw this.invalid('stock');
    }
  }
  private async images(
    tx: Prisma.TransactionClient,
    userId: string,
    ids: string[],
    productId?: string,
  ) {
    const rows = await tx.mediaAsset.findMany({
      where: { id: { in: ids } },
      include: { productImage: true, profilePhoto: true },
    });
    if (
      rows.length !== ids.length ||
      rows.some(
        (row) =>
          row.ownerUserId !== userId ||
          row.purpose !== 'product' ||
          row.state !== 'ready' ||
          row.profilePhoto ||
          (row.productImage && row.productImage.productId !== productId) ||
          (row.expiresAt && row.expiresAt <= this.clock.now()),
      )
    )
      throw new AuthError('NOT_FOUND', 404);
  }
  async catalogs(kind: 'category' | 'unit') {
    return {
      data:
        kind === 'category'
          ? await this.db.category.findMany({
              where: { active: true },
              select: { code: true, label: true },
              orderBy: { code: 'asc' },
            })
          : await this.db.unit.findMany({
              where: { active: true },
              select: { code: true, label: true, quantityScale: true },
              orderBy: { code: 'asc' },
            }),
    };
  }
  async list(userId: string, query: PaginationQuery) {
    return this.db.$transaction(
      async (tx) => {
        const where = { producer: { userId } };
        const total = await tx.product.count({ where });
        const offset = (query.page - 1) * query.pageSize;
        const rows =
          offset >= total
            ? []
            : await tx.product.findMany({
                where,
                include,
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                skip: offset,
                take: query.pageSize,
              });
        return {
          data: rows.map(toProductPrivate),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(userId: string, id: string) {
    const row = await this.db.product.findFirst({ where: { id, producer: { userId } }, include });
    if (!row) throw new AuthError('NOT_FOUND', 404);
    return { data: toProductPrivate(row) };
  }
  async create(context: AuthContext, input: ProductCreateInput) {
    return this.db.$transaction(async (tx) => {
      const actor = await this.profiles.actor(tx, context, 'producer', true);
      const {
        imageAssetIds,
        presentation,
        piecesPerPresentation,
        minimumQuantity,
        unitCode,
        stock: rawStock,
        ...fields
      } = input;
      void piecesPerPresentation;
      void minimumQuantity;
      const resolvedUnit = presentation ?? unitCode;
      const category = await tx.category.findUnique({ where: { code: input.categoryCode } });
      const unit = resolvedUnit
        ? await tx.unit.findUnique({ where: { code: resolvedUnit } })
        : null;
      if (!category?.active) throw this.invalid('categoryCode');
      if (!unit?.active || !resolvedUnit) throw this.invalid(presentation ? 'presentation' : 'unitCode');
      const stock = this.quantity(rawStock, presentation ? 0 : unit.quantityScale);
      await this.images(tx, context.user.id, imageAssetIds);
      const product = await tx.product.create({
        data: {
          ...fields,
          unitCode: resolvedUnit,
          stock,
          producerId: actor.producerProfile!.id,
          quantityScale: presentation ? 0 : unit.quantityScale,
          images: {
            create: imageAssetIds.map((mediaAssetId, position) => ({ mediaAssetId, position })),
          },
        },
        include,
      });
      await tx.mediaAsset.updateMany({
        where: { id: { in: imageAssetIds } },
        data: { expiresAt: null },
      });
      return {
        data: toProductPrivate(product),
        message:
          actor.producerProfile!.approvalStatus === 'pending'
            ? 'Guardado privado, pendiente de aprobación del productor.'
            : 'Producto guardado y habilitado para su catálogo público.',
      };
    });
  }
  async update(context: AuthContext, id: string, input: ProductUpdateInput) {
    return this.db.$transaction(async (tx) => {
      await this.profiles.actor(tx, context, 'producer', true);
      const current = await tx.product.findFirst({
        where: { id, producer: { userId: context.user.id } },
        include,
      });
      if (!current) throw new AuthError('NOT_FOUND', 404);
      if (current.deletedAt) throw new AuthError('RESOURCE_DELETED', 409);
      if (current.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (
        input.categoryCode &&
        input.categoryCode !== current.categoryCode &&
        !(await tx.category.findUnique({ where: { code: input.categoryCode } }))?.active
      )
        throw this.invalid('categoryCode');
      const { version, imageAssetIds, minimumQuantity, wholesaleTiers, ...fields } = input;
      if (minimumQuantity !== undefined) throw this.invalid('minimumQuantity');
      if (wholesaleTiers !== undefined) throw this.invalid('wholesaleTiers');
      if (fields.stock !== undefined)
        fields.stock = this.quantity(fields.stock, current.quantityScale);
      if (imageAssetIds) {
        await this.images(tx, context.user.id, imageAssetIds, id);
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: imageAssetIds.map((mediaAssetId, position) => ({
            productId: id,
            mediaAssetId,
            position,
          })),
        });
        await tx.mediaAsset.updateMany({
          where: { id: { in: imageAssetIds } },
          data: { expiresAt: null },
        });
        const detached = current.images
          .map((image) => image.mediaAssetId)
          .filter((old) => !imageAssetIds.includes(old));
        await tx.mediaAsset.updateMany({
          where: { id: { in: detached } },
          data: { expiresAt: new Date(this.clock.now().getTime() + 24 * 60 * 60_000) },
        });
      }
      const changed = await tx.product.updateMany({
        where: { id, version },
        data: { ...fields, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new AuthError('VERSION_CONFLICT', 409);
      return {
        data: toProductPrivate(await tx.product.findUniqueOrThrow({ where: { id }, include })),
      };
    });
  }
  async remove(context: AuthContext, id: string, version: number) {
    return this.db.$transaction(async (tx) => {
      await this.profiles.actor(tx, context, 'producer', true);
      const current = await tx.product.findFirst({
        where: { id, producer: { userId: context.user.id } },
      });
      if (!current) throw new AuthError('NOT_FOUND', 404);
      if (current.deletedAt) return;
      if (current.version !== version) throw new AuthError('VERSION_CONFLICT', 409);
      await tx.product.update({
        where: { id },
        data: { deletedAt: this.clock.now(), version: { increment: 1 } },
      });
    });
  }
  async withdraw(context: AuthContext, id: string, input: ProducerListingInput) {
    return this.db.$transaction(async (tx) => {
      await this.profiles.actor(tx, context, 'producer', true);
      const current = await tx.product.findFirst({
        where: { id, producer: { userId: context.user.id } },
      });
      if (!current) throw new AuthError('NOT_FOUND', 404);
      if (current.deletedAt) throw new AuthError('RESOURCE_DELETED', 409);
      if (current.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (current.hiddenAt) throw new AuthError('INVALID_TRANSITION', 409);
      const changed = await tx.product.updateMany({
        where: { id, version: input.version, hiddenAt: null },
        data: { hiddenAt: this.clock.now(), hiddenReason: null, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new AuthError('VERSION_CONFLICT', 409);
      return {
        data: toProductPrivate(await tx.product.findUniqueOrThrow({ where: { id }, include })),
      };
    });
  }
  async adminList(query: AdminProductQuery) {
    return this.db.$transaction(
      async (tx) => {
        const where: Prisma.ProductWhereInput = {
          ...(query.producerId ? { producerId: query.producerId } : {}),
          ...(query.hidden === undefined ? {} : { hiddenAt: query.hidden ? { not: null } : null }),
          ...(query.deleted === undefined
            ? {}
            : { deletedAt: query.deleted ? { not: null } : null }),
        };
        const total = await tx.product.count({ where });
        const offset = (query.page - 1) * query.pageSize;
        const rows =
          offset >= total
            ? []
            : await tx.product.findMany({
                where,
                include,
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                skip: offset,
                take: query.pageSize,
              });
        return {
          data: rows.map(toProductPrivate),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async hide(context: AuthContext, id: string, input: ProductVisibilityInput) {
    return this.db.$transaction(async (tx) => {
      await this.profiles.actor(tx, context, 'admin');
      const target = await tx.product.findUnique({ where: { id }, include: { producer: true } });
      if (!target) throw new AuthError('NOT_FOUND', 404);
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${target.producer.userId}::uuid FOR UPDATE`;
      const current = await tx.product.findUniqueOrThrow({ where: { id } });
      if (current.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (current.deletedAt) throw new AuthError('RESOURCE_DELETED', 409);
      if (!input.hidden || current.hiddenAt) throw new AuthError('INVALID_TRANSITION', 409);
      await tx.product.update({
        where: { id },
        data: {
          hiddenAt: this.clock.now(),
          hiddenReason: input.reason!,
          version: { increment: 1 },
        },
      });
      await tx.moderationEvent.create({
        data: {
          adminUserId: context.user.id,
          productId: id,
          action: 'hide',
          beforeState: 'not_hidden',
          afterState: 'hidden',
          reason: input.reason,
        },
      });
      return {
        data: toProductPrivate(await tx.product.findUniqueOrThrow({ where: { id }, include })),
      };
    });
  }
}
