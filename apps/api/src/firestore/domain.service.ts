import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  toProducerPrivate,
  toProducerPublic,
  toProducerSummary,
  toProductPrivate,
  toProductPublic,
  toProductSummary,
  toAdminUser,
  paginationMeta,
  validateQuantityForScale,
  checkQuantitySelection,
  stockSchema,
  nextOrderStatus,
  orderDetailSchema,
  orderListSchema,
  favoriteListSchema,
  orderMessageListSchema,
  orderMessageSchema,
  inboxSchema,
  type OrderStatusUpdate,
  type CheckoutInput,
  type CheckoutResult,
  type CheckoutSummary,
  type ProductSearchQuery,
  type ProductSummary,
  type ProfileUpdateInput,
  type ProducerStatusInput,
  type ProductCreateInput,
  type ProductUpdateInput,
  type ProductVisibilityInput,
  type ProducerListingInput,
  type PaginationQuery,
  type OrderListQuery,
  type AdminProducerQuery,
  type AdminProductQuery,
} from '@agroconecta/contracts';
import { FireAuth, digest } from './auth.service';
import type { UnitOfWork } from './marketplace-store';
import type {
  User,
  Profile,
  Product,
  Media,
  Category,
  Unit,
  Moderation,
  Context,
  Cart,
  Order,
  FavoriteList,
  InboxCursor,
  OrderMessage,
  CheckoutAttempt,
} from './models';
import { AuthError } from '../auth/auth.error';
import { syncFireCatalog } from './catalog';

function scaled(value: string, scale: number) {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(scale, '0'));
}

function decimalString(value: bigint, scale: number) {
  const digits = value.toString().padStart(scale + 1, '0');
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

@Injectable()
export class FireDomain {
  constructor(readonly auth: FireAuth) {}
  shoppingEnabled() {
    return process.env.SHOPPING_DEMO_ENABLED === 'true';
  }
  private requireShopping() {
    if (!this.shoppingEnabled()) throw new AuthError('NOT_FOUND', 404);
  }
  private invalid(field: string) {
    return new BadRequestException({
      code: 'VALIDATION_ERROR',
      fieldErrors: { [field]: ['Valor no permitido para la selección actual'] },
    });
  }
  private stock(value: string, scale: 0 | 3) {
    try {
      return validateQuantityForScale(value, scale);
    } catch {
      throw this.invalid('stock');
    }
  }
  private page<T>(rows: T[], query: PaginationQuery) {
    return {
      data: rows.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
      meta: paginationMeta(query.page, query.pageSize, rows.length),
    };
  }
  private async profileRecord(tx: UnitOfWork, p: Profile) {
    const user = await tx.get<User>('users', p.userId);
    if (!user) throw new AuthError('NOT_FOUND', 404);
    const photo = p.photoAssetId ? await tx.get<Media>('media', p.photoAssetId) : null;
    return {
      ...p,
      user: { active: user.active && user.role === 'producer' },
      photo: photo?.state === 'ready' ? { id: photo.id } : null,
    };
  }
  private async productRecord(tx: UnitOfWork, p: Product) {
    const profile = await tx.get<Profile>('profiles', p.producerId),
      unit = await tx.get<Unit>('units', p.unitCode),
      category = await tx.get<Category>('categories', p.categoryCode);
    if (!profile || !unit || !category) throw new AuthError('NOT_FOUND', 404);
    const producer = await this.profileRecord(tx, profile),
      images = [];
    for (let position = 0; position < p.imageAssetIds.length; position++) {
      const media = await tx.get<Media>('media', p.imageAssetIds[position]);
      if (!media) throw new AuthError('NOT_FOUND', 404);
      images.push({ position, media: { id: media.id, state: media.state } });
    }
    return {
      ...p,
      hiddenAt: p.hiddenAt === null ? null : new Date(p.hiddenAt),
      deletedAt: p.deletedAt === null ? null : new Date(p.deletedAt),
      unit: { code: unit.code, label: unit.label, quantityScale: unit.quantityScale },
      category: { code: category.code, label: category.label },
      producer,
      images,
    };
  }
  private visible(p: Profile, user: User | null) {
    return p.approvalStatus === 'approved' && user?.active === true && user.role === 'producer';
  }
  private async publicProduct(tx: UnitOfWork, p: Product) {
    if (p.hiddenAt !== null || p.deletedAt !== null || !p.imageAssetIds.length) return null;
    const profile = await tx.get<Profile>('profiles', p.producerId);
    if (!profile || !this.visible(profile, await tx.get<User>('users', profile.userId)))
      return null;
    for (const id of p.imageAssetIds) {
      const media = await tx.get<Media>('media', id);
      if (
        !media ||
        media.state !== 'ready' ||
        media.purpose !== 'product' ||
        media.association?.id !== p.id ||
        media.association.kind !== 'product'
      )
        return null;
    }
    return this.productRecord(tx, p);
  }
  async ownProfile(context: Context) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      return { data: toProducerPrivate(await this.profileRecord(tx, actor.profile!)) };
    });
  }
  async updateProfile(context: Context, input: ProfileUpdateInput) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true),
        current = actor.profile!;
      if (current.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      const photo = input.photoAssetId ? await tx.get<Media>('media', input.photoAssetId) : null;
      if (
        input.photoAssetId &&
        (!photo ||
          photo.ownerUserId !== actor.user.id ||
          photo.purpose !== 'profile' ||
          photo.state !== 'ready' ||
          (photo.expiresAt !== null && photo.expiresAt <= this.auth.now()) ||
          (photo.association &&
            !(photo.association.kind === 'profile' && photo.association.id === current.id)))
      )
        throw new AuthError('NOT_FOUND', 404);
      const { version, ...fields } = input;
      const next = { ...current, ...fields, version: version + 1, updatedAt: this.auth.now() };
      if (
        fields.photoAssetId !== undefined &&
        current.photoAssetId &&
        current.photoAssetId !== fields.photoAssetId
      ) {
        const old = await tx.get<Media>('media', current.photoAssetId);
        if (old)
          tx.put('media', {
            ...old,
            association: null,
            expiresAt: this.auth.now() + 24 * 60 * 60000,
          });
      }
      if (photo)
        tx.put('media', {
          ...photo,
          association: { kind: 'profile', id: current.id },
          expiresAt: null,
        });
      tx.put('profiles', next);
      return { data: toProducerPrivate(await this.profileRecord(tx, next)) };
    });
  }
  async adminUsers(context: Context, query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const rows = (await tx.list<User>('users')).sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const user of rows) {
        const profile = user.producerId ? await tx.get<Profile>('profiles', user.producerId) : null;
        views.push(
          toAdminUser({ ...user, createdAt: new Date(user.createdAt), producerProfile: profile }),
        );
      }
      return this.page(views, query);
    });
  }
  async adminProducers(context: Context, query: AdminProducerQuery) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const rows = (
        await tx.list<Profile>('profiles', query.status ? [['approvalStatus', query.status]] : [])
      ).sort(
        (a, b) => a.businessName.localeCompare(b.businessName, 'es') || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const p of rows) views.push(toProducerPrivate(await this.profileRecord(tx, p)));
      return this.page(views, query);
    });
  }
  async adminProducer(context: Context, id: string) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const p = await tx.get<Profile>('profiles', id);
      if (!p) throw new AuthError('NOT_FOUND', 404);
      return { data: toProducerPrivate(await this.profileRecord(tx, p)) };
    });
  }
  async moderate(context: Context, id: string, input: ProducerStatusInput) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const p = await tx.get<Profile>('profiles', id);
      if (!p) throw new AuthError('NOT_FOUND', 404);
      if (p.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (!(
        (p.approvalStatus === 'pending' && ['approved', 'rejected'].includes(input.status)) ||
        (p.approvalStatus === 'approved' && input.status === 'suspended')
      ))
        throw new AuthError('INVALID_TRANSITION', 409);
      const next = {
        ...p,
        approvalStatus: input.status,
        version: p.version + 1,
        updatedAt: this.auth.now(),
      };
      tx.put('profiles', next);
      tx.put<Moderation>('moderation', {
        id: randomUUID(),
        adminUserId: context.user.id,
        producerId: id,
        productId: null,
        action:
          input.status === 'approved'
            ? 'approve'
            : input.status === 'rejected'
              ? 'reject'
              : 'suspend',
        beforeState: p.approvalStatus,
        afterState: input.status,
        reason: input.reason ?? null,
        createdAt: this.auth.now(),
      });
      return { data: toProducerPrivate(await this.profileRecord(tx, next)) };
    });
  }
  async catalogs(kind: 'categories' | 'units') {
    return this.auth.store.run(async (tx) => ({
      data: (await tx.list<Category | Unit>(kind))
        .filter((row) => row.active)
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((row) =>
          kind === 'units'
            ? { code: row.code, label: row.label, quantityScale: (row as Unit).quantityScale }
            : { code: row.code, label: row.label },
        ),
    }));
  }
  async syncCatalog() {
    return syncFireCatalog(this.auth.store);
  }
  private async associations(tx: UnitOfWork, userId: string, ids: string[], productId?: string) {
    for (const id of ids) {
      const media = await tx.get<Media>('media', id);
      if (
        !media ||
        media.ownerUserId !== userId ||
        media.purpose !== 'product' ||
        media.state !== 'ready' ||
        (media.expiresAt !== null && media.expiresAt <= this.auth.now()) ||
        (media.association &&
          !(media.association.kind === 'product' && media.association.id === productId))
      )
        throw new AuthError('NOT_FOUND', 404);
    }
  }
  async create(context: Context, input: ProductCreateInput) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true),
        category = await tx.get<Category>('categories', input.categoryCode),
        unitCode = input.presentation ?? input.unitCode,
        unit = unitCode ? await tx.get<Unit>('units', unitCode) : null;
      if (!category?.active) throw this.invalid('categoryCode');
      if (!unit?.active || !unitCode) throw this.invalid(input.presentation ? 'presentation' : 'unitCode');
      const stock = this.stock(input.stock, input.presentation ? 0 : unit.quantityScale);
      await this.associations(tx, actor.user.id, input.imageAssetIds);
      const now = this.auth.now(),
        pieces = !input.presentation
          ? undefined
          : input.presentation === 'unidad'
            ? '1'
            : input.presentation === 'docena'
              ? '12'
              : input.piecesPerPresentation,
        p: Product = {
          id: randomUUID(),
          producerId: actor.profile!.id,
          name: input.name,
          description: input.description,
          price: input.price,
          currency: input.currency,
          stock,
          categoryCode: input.categoryCode,
          unitCode,
          quantityScale: input.presentation ? 0 : unit.quantityScale,
          imageAssetIds: input.imageAssetIds,
          ...(input.presentation
            ? {
                presentation: input.presentation,
                piecesPerPresentation: pieces,
                minimumQuantity: input.minimumQuantity,
              }
            : {}),
          version: 1,
          hiddenAt: null,
          hiddenReason: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
      tx.put('products', p);
      for (const id of p.imageAssetIds) {
        const media = (await tx.get<Media>('media', id))!;
        tx.put('media', { ...media, association: { kind: 'product', id: p.id }, expiresAt: null });
      }
      return {
        data: toProductPrivate(await this.productRecord(tx, p)),
        message:
          actor.profile!.approvalStatus === 'pending'
            ? 'Guardado privado, pendiente de aprobación del productor.'
            : 'Producto guardado y habilitado para su catálogo público.',
      };
    });
  }
  async ownProducts(context: Context, query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      const rows = (await tx.list<Product>('products', [['producerId', actor.profile!.id]])).sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const p of rows) views.push(toProductPrivate(await this.productRecord(tx, p)));
      return this.page(views, query);
    });
  }
  async ownProduct(context: Context, id: string) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer'),
        p = await tx.get<Product>('products', id);
      if (!p || p.producerId !== actor.profile!.id) throw new AuthError('NOT_FOUND', 404);
      return { data: toProductPrivate(await this.productRecord(tx, p)) };
    });
  }
  async update(context: Context, id: string, input: ProductUpdateInput) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true),
        p = await tx.get<Product>('products', id);
      if (!p || p.producerId !== actor.profile!.id) throw new AuthError('NOT_FOUND', 404);
      if (p.deletedAt !== null) throw new AuthError('RESOURCE_DELETED', 409);
      if (p.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (
        input.categoryCode &&
        input.categoryCode !== p.categoryCode &&
        !(await tx.get<Category>('categories', input.categoryCode))?.active
      )
        throw this.invalid('categoryCode');
      const { version, ...fields } = input;
      const next: Product = {
        ...p,
        ...fields,
        stock: input.stock === undefined ? p.stock : this.stock(input.stock, p.quantityScale),
        version: version + 1,
        updatedAt: this.auth.now(),
      };
      if (input.imageAssetIds) {
        await this.associations(tx, actor.user.id, input.imageAssetIds, p.id);
        for (const id of p.imageAssetIds)
          if (!input.imageAssetIds.includes(id)) {
            const media = (await tx.get<Media>('media', id))!;
            tx.put('media', {
              ...media,
              association: null,
              expiresAt: this.auth.now() + 24 * 60 * 60000,
            });
          }
        for (const id of input.imageAssetIds) {
          const media = (await tx.get<Media>('media', id))!;
          tx.put('media', {
            ...media,
            association: { kind: 'product', id: p.id },
            expiresAt: null,
          });
        }
      }
      tx.put('products', next);
      return { data: toProductPrivate(await this.productRecord(tx, next)) };
    });
  }
  async remove(context: Context, id: string, version: number) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true),
        p = await tx.get<Product>('products', id);
      if (!p || p.producerId !== actor.profile!.id) throw new AuthError('NOT_FOUND', 404);
      if (p.deletedAt !== null) return;
      if (p.version !== version) throw new AuthError('VERSION_CONFLICT', 409);
      tx.put('products', {
        ...p,
        deletedAt: this.auth.now(),
        version: p.version + 1,
        updatedAt: this.auth.now(),
      });
    });
  }
  async withdraw(context: Context, id: string, input: ProducerListingInput) {
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true),
        p = await tx.get<Product>('products', id);
      if (!p || p.producerId !== actor.profile!.id) throw new AuthError('NOT_FOUND', 404);
      if (p.deletedAt !== null) throw new AuthError('RESOURCE_DELETED', 409);
      if (p.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (p.hiddenAt !== null) throw new AuthError('INVALID_TRANSITION', 409);
      const next = {
        ...p,
        hiddenAt: this.auth.now(),
        hiddenReason: null,
        version: p.version + 1,
        updatedAt: this.auth.now(),
      };
      tx.put('products', next);
      return { data: toProductPrivate(await this.productRecord(tx, next)) };
    });
  }
  async adminProducts(context: Context, query: AdminProductQuery) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const rows = (
        await tx.list<Product>(
          'products',
          query.producerId ? [['producerId', query.producerId]] : [],
        )
      )
        .filter(
          (p) =>
            (query.hidden === undefined || query.hidden === (p.hiddenAt !== null)) &&
            (query.deleted === undefined || query.deleted === (p.deletedAt !== null)),
        )
        .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
      const views = [];
      for (const p of rows) views.push(toProductPrivate(await this.productRecord(tx, p)));
      return this.page(views, query);
    });
  }
  async hide(context: Context, id: string, input: ProductVisibilityInput) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const p = await tx.get<Product>('products', id);
      if (!p) throw new AuthError('NOT_FOUND', 404);
      if (p.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (p.deletedAt !== null) throw new AuthError('RESOURCE_DELETED', 409);
      if (!input.hidden || p.hiddenAt !== null) throw new AuthError('INVALID_TRANSITION', 409);
      const next = {
        ...p,
        hiddenAt: this.auth.now(),
        hiddenReason: input.reason!,
        version: p.version + 1,
        updatedAt: this.auth.now(),
      };
      tx.put('products', next);
      tx.put<Moderation>('moderation', {
        id: randomUUID(),
        adminUserId: context.user.id,
        productId: id,
        producerId: null,
        action: 'hide',
        beforeState: 'not_hidden',
        afterState: 'hidden',
        reason: input.reason!,
        createdAt: this.auth.now(),
      });
      return { data: toProductPrivate(await this.productRecord(tx, next)) };
    });
  }
  private ratingMap(orders: Order[]) {
    const stats = new Map<string, { sum: number; count: number }>();
    for (const order of orders) {
      if (!order.rating) continue;
      const current = stats.get(order.producerId) ?? { sum: 0, count: 0 };
      current.sum += order.rating;
      current.count += 1;
      stats.set(order.producerId, current);
    }
    return stats;
  }
  private rated<T extends { id: string }>(
    row: T,
    stats: Map<string, { sum: number; count: number }>,
  ) {
    const stat = stats.get(row.id);
    if (!stat?.count) return row;
    return {
      ...row,
      ratingCount: stat.count,
      ratingAverage: Math.round((stat.sum / stat.count) * 10) / 10,
    };
  }
  async producers(query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const stats = this.ratingMap(await tx.list<Order>('orders'));
      const rows = (await tx.list<Profile>('profiles', [['approvalStatus', 'approved']])).sort(
        (a, b) => a.businessName.localeCompare(b.businessName, 'es') || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const p of rows)
        if (this.visible(p, await tx.get<User>('users', p.userId)))
          views.push(this.rated(toProducerSummary(await this.profileRecord(tx, p)), stats));
      return this.page(views, query);
    });
  }
  async producer(id: string) {
    return this.auth.store.run(async (tx) => {
      const p = await tx.get<Profile>('profiles', id);
      if (!p || !this.visible(p, await tx.get<User>('users', p.userId)))
        throw new AuthError('NOT_FOUND', 404);
      const stats = this.ratingMap(await tx.list<Order>('orders', [['producerId', id]]));
      return { data: this.rated(toProducerPublic(await this.profileRecord(tx, p)), stats) };
    });
  }
  async publicProducts(id: string, query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const profile = await tx.get<Profile>('profiles', id);
      if (!profile || !this.visible(profile, await tx.get<User>('users', profile.userId)))
        throw new AuthError('NOT_FOUND', 404);
      const rows = (await tx.list<Product>('products', [['producerId', id]])).sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const p of rows) {
        const row = await this.publicProduct(tx, p);
        if (row) views.push(toProductSummary(row));
      }
      return this.page(views, query);
    });
  }
  async publicDetail(id: string) {
    return this.auth.store.run(async (tx) => {
      const p = await tx.get<Product>('products', id),
        row = p ? await this.publicProduct(tx, p) : null;
      if (!row) throw new AuthError('NOT_FOUND', 404);
      return { data: toProductPublic(row) };
    });
  }
  async searchProducts(query: ProductSearchQuery) {
    this.requireShopping();
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const term = query.q ? normalize(query.q) : '';
    return this.auth.store.run(async (tx) => {
      const rows = await tx.list<Product>(
        'products',
        query.categoryId ? [['categoryCode', query.categoryId]] : [],
      );
      rows.sort((a, b) => a.name.localeCompare(b.name, 'es') || a.id.localeCompare(b.id));
      const views = [];
      for (const p of rows) {
        if (query.availability && (p.stock === '0') !== (query.availability === 'sold_out'))
          continue;
        if (term && !normalize(p.name).includes(term)) {
          const profile = await tx.get<Profile>('profiles', p.producerId);
          if (!profile || !normalize(profile.businessName).includes(term)) continue;
        }
        const row = await this.publicProduct(tx, p);
        if (row) views.push(toProductPublic(row));
      }
      return this.page(views, query);
    });
  }
  async producerOverview(context: Context) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      const rows = await tx.list<Product>('products', [['producerId', actor.profile!.id]]);
      const orders = await tx.list<Order>('orders', [['producerId', actor.profile!.id]]);
      const active = rows.filter((p) => p.deletedAt === null && p.hiddenAt === null);
      const rated = orders.filter((order) => order.rating);
      const ratingCount = rated.length;
      return {
        data: {
          businessName: actor.profile!.businessName,
          approvalStatus: actor.profile!.approvalStatus,
          active: active.length,
          soldOut: active.filter((p) => p.stock === '0').length,
          pendingOrders: orders.filter((order) => order.status === 'PENDING').length,
          ratingCount,
          ratingAverage: ratingCount
            ? Math.round((rated.reduce((sum, order) => sum + (order.rating ?? 0), 0) / ratingCount) * 10) / 10
            : null,
        },
      };
    });
  }
  async favorites(context: Context) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const saved = await tx.get<FavoriteList>('favorites', user.id);
      const data = [];
      for (const id of saved?.productIds ?? []) {
        const product = await tx.get<Product>('products', id);
        const row = product ? await this.publicProduct(tx, product) : null;
        if (row) data.push(toProductPublic(row));
      }
      return favoriteListSchema.parse({ data });
    });
  }

  async saveFavorite(context: Context, productId: string, remove = false) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const saved = await tx.get<FavoriteList>('favorites', user.id);
      const ids = saved?.productIds ?? [];
      if (remove) {
        tx.put<FavoriteList>('favorites', {
          id: user.id,
          productIds: ids.filter((id) => id !== productId),
        });
        return;
      }
      if (!ids.includes(productId)) {
        const product = await tx.get<Product>('products', productId);
        const row = product ? await this.publicProduct(tx, product) : null;
        if (!row) throw new AuthError('NOT_FOUND', 404);
        if (ids.length >= 50) throw new AuthError('INVALID_TRANSITION', 409);
      }
      tx.put<FavoriteList>('favorites', {
        id: user.id,
        productIds: ids.includes(productId) ? ids : [...ids, productId],
      });
    });
  }

  async customerCart(context: Context) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const cart = await tx.get<Cart>('carts', user.id);
      const groups = new Map<
        string,
        {
          producerId: string;
          businessName: string | null;
          items: { productId: string; quantity: string; product: ProductSummary | null }[];
        }
      >();
      for (const item of cart?.items ?? []) {
        const p = await tx.get<Product>('products', item.productId);
        const row = p ? await this.publicProduct(tx, p) : null;
        const group = groups.get(item.producerId) ?? {
          producerId: item.producerId,
          businessName: null,
          items: [],
        };
        if (row) group.businessName = row.producer.businessName;
        group.items.push({
          productId: item.productId,
          quantity: item.quantity,
          product: row ? toProductSummary(row) : null,
        });
        groups.set(item.producerId, group);
      }
      return { data: [...groups.values()] };
    });
  }
  async changeCart(context: Context, productId: string, quantity?: string) {
    this.requireShopping();
    await this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const cart = await tx.get<Cart>('carts', user.id);
      const items = cart?.items ?? [];
      if (quantity === undefined) {
        if (items.some((item) => item.productId === productId))
          tx.put<Cart>('carts', {
            id: user.id,
            items: items.filter((item) => item.productId !== productId),
          });
        return;
      }
      const product = await tx.get<Product>('products', productId);
      const row = product ? await this.publicProduct(tx, product) : null;
      if (!row) throw new AuthError('NOT_FOUND', 404);
      const selection = checkQuantitySelection(
        quantity,
        row.stock,
        row.unit.quantityScale,
        row.minimumQuantity,
      );
      if (!selection.valid) throw this.invalid('quantity');
      const index = items.findIndex((item) => item.productId === productId);
      if (index < 0 && items.length >= 50) throw this.invalid('cart');
      const item = { productId, producerId: row.producerId, quantity: selection.quantity };
      const next =
        index < 0 ? [...items, item] : items.map((previous, i) => (i === index ? item : previous));
      tx.put<Cart>('carts', { id: user.id, items: next });
    });
  }

  private async quote(tx: UnitOfWork, cart: Cart | null, customerId: string, producerId: string) {
    const items = (cart?.items ?? [])
      .filter((item) => item.producerId === producerId)
      .sort((a, b) => a.productId.localeCompare(b.productId));
    if (!items.length) throw new AuthError('CHECKOUT_EMPTY', 409);

    const lines: CheckoutSummary['lines'] = [];
    const stockUpdates: { product: Product; stock: string }[] = [];
    let total = 0n;
    let businessName = '';
    for (const item of items) {
      const product = await tx.get<Product>('products', item.productId);
      const row = product?.producerId === producerId ? await this.publicProduct(tx, product) : null;
      if (!row || !product) throw new AuthError('CHECKOUT_UNAVAILABLE', 409);
      const selection = checkQuantitySelection(
        item.quantity,
        row.stock,
        row.unit.quantityScale,
        row.minimumQuantity,
      );
      if (!selection.valid) throw new AuthError('CHECKOUT_STOCK', 409, undefined, row.stock);
      const quantity = scaled(selection.quantity, 3);
      // Half up per line. Prices are centavos and quantities are thousandths.
      const cents = (scaled(row.price, 2) * quantity + 500n) / 1000n;
      total += cents;
      businessName = row.producer.businessName;
      lines.push({
        productId: product.id,
        name: row.name,
        unit: row.unit,
        quantity: selection.quantity,
        unitPrice: row.price,
        subtotal: decimalString(cents, 2),
        ...(row.presentation ? { presentation: row.presentation } : {}),
      });
      stockUpdates.push({
        product,
        stock: stockSchema.parse(decimalString(scaled(row.stock, 3) - quantity, 3)),
      });
    }
    const summary: CheckoutSummary = {
      producerId,
      businessName,
      currency: 'DOP',
      fulfillment: 'pickup',
      pickupCost: '0.00',
      lines,
      subtotal: decimalString(total, 2),
      total: decimalString(total, 2),
    };
    return { summary, stockUpdates, summaryVersion: digest(JSON.stringify([customerId, summary])) };
  }

  async checkoutQuote(context: Context, producerId: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const { summary, summaryVersion } = await this.quote(
        tx,
        await tx.get<Cart>('carts', user.id),
        user.id,
        producerId,
      );
      return { data: { ...summary, summaryVersion } };
    });
  }

  async checkout(context: Context, input: CheckoutInput) {
    this.requireShopping();
    const fingerprint = digest(
      JSON.stringify([input.producerId, input.summaryVersion, input.paymentAction]),
    );
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const attemptId = `${user.id}_${input.idempotencyKey}`;
      const previous = await tx.get<CheckoutAttempt>('checkoutAttempts', attemptId);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new AuthError('IDEMPOTENCY_CONFLICT', 409);
        return { data: previous.result };
      }
      const cart = await tx.get<Cart>('carts', user.id);
      const { summary, summaryVersion, stockUpdates } = await this.quote(
        tx,
        cart,
        user.id,
        input.producerId,
      );
      if (summaryVersion !== input.summaryVersion) throw new AuthError('CHECKOUT_CHANGED', 409);

      const now = this.auth.now();
      let result: CheckoutResult = { outcome: 'declined' };
      if (input.paymentAction === 'approve') {
        const orderId = randomUUID();
        tx.put<Order>('orders', {
          ...summary,
          id: orderId,
          customerId: user.id,
          status: 'PENDING',
          payment: { mode: 'simulated', status: 'approved' },
          history: [{ status: 'PENDING', actorId: user.id, at: now }],
          createdAt: now,
          updatedAt: now,
        });
        for (const { product, stock } of stockUpdates) {
          tx.put<Product>('products', {
            ...product,
            stock,
            version: product.version + 1,
            updatedAt: now,
          });
        }
        tx.put<Cart>('carts', {
          id: user.id,
          items: cart!.items.filter((item) => item.producerId !== input.producerId),
        });
        result = { outcome: 'approved', orderId, total: summary.total };
      }
      tx.put<CheckoutAttempt>('checkoutAttempts', {
        id: attemptId,
        fingerprint,
        result,
        createdAt: now,
      });
      return { data: result };
    });
  }

  private async ownedOrder(
    tx: UnitOfWork,
    actor: Context,
    role: 'client' | 'producer',
    id: string,
  ) {
    const order = await tx.get<Order>('orders', id);
    if (
      !order ||
      (role === 'client'
        ? order.customerId !== actor.user.id
        : order.producerId !== actor.profile!.id)
    ) {
      throw new AuthError('NOT_FOUND', 404);
    }
    return order;
  }

  private async buyerName(tx: UnitOfWork, customerId: string) {
    return (await tx.get<User>('users', customerId))?.name || 'Cliente';
  }

  private async orderDetail(tx: UnitOfWork, order: Order) {
    return orderDetailSchema.parse({
      data: {
        ...order,
        customerName: await this.buyerName(tx, order.customerId),
        createdAt: new Date(order.createdAt).toISOString(),
        pickupNote: order.pickupNote ?? null,
        rating: order.rating ?? null,
        history: order.history.map((event) => ({
          status: event.status,
          at: new Date(event.at).toISOString(),
        })),
      },
    });
  }

  async orders(context: Context, role: 'client' | 'producer', query: OrderListQuery) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      const filter: [string, string] =
        role === 'client' ? ['customerId', actor.user.id] : ['producerId', actor.profile!.id];
      const open = new Set(['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP']);
      const orders = (await tx.list<Order>('orders', [filter])).filter((order) =>
        query.view === 'open'
          ? open.has(order.status)
          : query.view === 'done'
            ? !open.has(order.status)
            : true,
      );
      orders.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
      const page = this.page(orders, query);
      return orderListSchema.parse({
        ...page,
        data: await Promise.all(
          page.data.map(async (order) => ({
            ...order,
            customerName: await this.buyerName(tx, order.customerId),
            createdAt: new Date(order.createdAt).toISOString(),
            rating: order.rating ?? null,
          })),
        ),
      });
    });
  }

  async order(context: Context, role: 'client' | 'producer', id: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      return this.orderDetail(tx, await this.ownedOrder(tx, actor, role, id));
    });
  }

  async changeOrder(
    context: Context,
    role: 'client' | 'producer',
    id: string,
    input: OrderStatusUpdate,
  ) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      const order = await this.ownedOrder(tx, actor, role, id);
      if (role === 'producer' && actor.profile!.approvalStatus !== 'approved')
        throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
      const messages = await tx.list<OrderMessage>('orderMessages', [['orderId', id]]);
      const previous = Math.max(
        order.history.reduce((max, event) => Math.max(max, event.at), 0),
        messages.reduce((max, message) => Math.max(max, message.createdAt), 0),
      );
      const now = Math.max(this.auth.now(), previous + 1);
      const cancelling = input.status === 'CANCELLED';
      if (cancelling && order.status === 'CANCELLED') return this.orderDetail(tx, order);
      if (
        cancelling
          ? order.status !== 'PENDING'
          : role !== 'producer' || nextOrderStatus[order.status] !== input.status
      ) {
        throw new AuthError('INVALID_TRANSITION', 409);
      }
      if (cancelling) {
        // Restore even when the original listing was hidden or logically deleted.
        for (const line of order.lines) {
          const product = await tx.get<Product>('products', line.productId);
          if (
            !product ||
            product.producerId !== order.producerId ||
            product.unitCode !== line.unit.code ||
            product.quantityScale !== line.unit.quantityScale
          ) {
            throw new AuthError('ORDER_STOCK_CONFLICT', 409);
          }
          const stock = stockSchema.safeParse(
            decimalString(scaled(product.stock, 3) + scaled(line.quantity, 3), 3),
          );
          if (!stock.success) throw new AuthError('ORDER_STOCK_CONFLICT', 409);
          tx.put<Product>('products', {
            ...product,
            stock: stock.data,
            version: product.version + 1,
            updatedAt: now,
          });
        }
      }
      const next: Order = {
        ...order,
        status: input.status,
        updatedAt: now,
        payment: cancelling ? { mode: 'simulated', status: 'voided' } : order.payment,
        ...(input.status === 'READY_FOR_PICKUP' ? { pickupNote: input.pickupNote } : {}),
        history: [...order.history, { status: input.status, actorId: actor.user.id, at: now }],
      };
      tx.put<Order>('orders', next);
      return this.orderDetail(tx, next);
    });
  }

  async rateOrder(context: Context, id: string, score: number) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'client');
      const order = await this.ownedOrder(tx, actor, 'client', id);
      if (order.status !== 'DELIVERED') throw new AuthError('INVALID_TRANSITION', 409);
      if (order.rating) {
        if (order.rating === score) return this.orderDetail(tx, order);
        throw new AuthError('INVALID_TRANSITION', 409);
      }
      const next: Order = { ...order, rating: score, updatedAt: this.auth.now() };
      tx.put<Order>('orders', next);
      return this.orderDetail(tx, next);
    });
  }

  async inbox(context: Context, role: 'client' | 'producer') {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      const filter: [string, string] =
        role === 'client' ? ['customerId', actor.user.id] : ['producerId', actor.profile!.id];
      const orders = await tx.list<Order>('orders', [filter]);
      const owned = new Set(orders.map((order) => order.id));
      const latest = new Map<string, OrderMessage>();
      for (const message of await tx.list<OrderMessage>('orderMessages')) {
        if (!owned.has(message.orderId)) continue;
        const current = latest.get(message.orderId);
        if (
          !current ||
          message.createdAt > current.createdAt ||
          (message.createdAt === current.createdAt && message.id > current.id)
        )
          latest.set(message.orderId, message);
      }
      const names = new Map<string, string>();
      if (role === 'producer') {
        for (const order of orders) {
          if (names.has(order.customerId)) continue;
          const customer = await tx.get<User>('users', order.customerId);
          names.set(order.customerId, customer?.name || 'Cliente');
        }
      }
      const cursor = await tx.get<InboxCursor>('inboxCursors', actor.user.id);
      const seen = cursor?.seen ?? {};
      const data = orders
        .map((order) => {
          const message = latest.get(order.id);
          const text = message?.text ?? '';
          const openedAt = seen[order.id] ?? 0;
          const lastEvent = order.history.at(-1);
          const chatUnseen = Boolean(
            message && message.role !== role && openedAt < message.createdAt,
          );
          const statusUnseen = Boolean(
            lastEvent && lastEvent.actorId !== actor.user.id && openedAt < lastEvent.at,
          );
          return {
            orderId: order.id,
            title:
              role === 'client' ? order.businessName : (names.get(order.customerId) ?? 'Cliente'),
            status: order.status,
            closed: order.status === 'DELIVERED' || order.status === 'CANCELLED',
            preview: message ? (text.length > 80 ? `${text.slice(0, 79)}…` : text) : null,
            from: message?.role ?? null,
            at: new Date(message?.createdAt ?? order.updatedAt).toISOString(),
            unseen: chatUnseen || statusUnseen,
          };
        })
        .sort((a, b) => b.at.localeCompare(a.at) || a.orderId.localeCompare(b.orderId));
      return inboxSchema.parse({ data });
    });
  }

  async markSeen(context: Context, role: 'client' | 'producer', id: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      const order = await this.ownedOrder(tx, actor, role, id);
      const rows = await tx.list<OrderMessage>('orderMessages', [['orderId', id]]);
      const eventAt = order.history.reduce((max, event) => Math.max(max, event.at), 0);
      const at = Math.max(
        rows.reduce((max, message) => Math.max(max, message.createdAt), 0),
        eventAt,
        this.auth.now(),
      );
      const current = await tx.get<InboxCursor>('inboxCursors', actor.user.id);
      const seen = { ...(current?.seen ?? {}) };
      if ((seen[id] ?? 0) >= at) return;
      seen[id] = at;
      tx.put<InboxCursor>('inboxCursors', { id: actor.user.id, seen });
    });
  }

  async orderMessages(context: Context, role: 'client' | 'producer', id: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      await this.ownedOrder(tx, actor, role, id);
      const rows = (await tx.list<OrderMessage>('orderMessages', [['orderId', id]])).sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      return orderMessageListSchema.parse({
        data: rows.map((message) => this.messageView(message)),
      });
    });
  }

  async createOrderMessage(
    context: Context,
    role: 'client' | 'producer',
    id: string,
    text: string,
  ) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      if (role === 'producer' && actor.profile!.approvalStatus !== 'approved')
        throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
      const order = await this.ownedOrder(tx, actor, role, id);
      if (order.status === 'DELIVERED' || order.status === 'CANCELLED')
        throw new AuthError('INVALID_TRANSITION', 409);
      const existing = await tx.list<OrderMessage>('orderMessages', [['orderId', id]]);
      const latest = existing.reduce((max, message) => Math.max(max, message.createdAt), 0);
      const message: OrderMessage = {
        id: randomUUID(),
        orderId: id,
        authorName: actor.user.name,
        role,
        text,
        createdAt: Math.max(this.auth.now(), latest + 1),
      };
      tx.put('orderMessages', message);
      return { data: orderMessageSchema.parse(this.messageView(message)) };
    });
  }

  private messageView(message: OrderMessage) {
    return { ...message, createdAt: new Date(message.createdAt).toISOString() };
  }
}
