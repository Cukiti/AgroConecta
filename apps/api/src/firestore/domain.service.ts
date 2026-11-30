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
  toAdminProducer,
  adminOverviewSchema,
  paginationMeta,
  validateQuantityForScale,
  checkQuantitySelection,
  purchaseSubtotal,
  purchaseUnitPrice,
  wholesaleTiersFit,
  wholesaleQuoteSchema,
  stockSchema,
  nextOrderStatus,
  orderDetailSchema,
  orderListSchema,
  favoriteListSchema,
  orderMessageListSchema,
  orderMessageSchema,
  inboxSchema,
  dominicanProvinces,
  normalizePlace,
  provinceForLocation,
  matchesProducerFilters,
  type OrderStatusUpdate,
  type OrderMessageInput,
  type CheckoutInput,
  type ReservationInput,
  type ProductReviewInput,
  productReviewSchema,
  type DirectItem,
  type SalesPeriod,
  type CheckoutResult,
  type CheckoutSummary,
  type DeliveryOption,
  type QuotedDelivery,
  type WholesaleQuoteRequest,
  type WholesaleQuoteOffer,
  type ProductSearchQuery,
  type ProducerSearchQuery,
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
  type AdminUserQuery,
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
  StoredReview,
  CheckoutAttempt,
  CheckoutReservation,
  DeliverySettings,
  WholesaleQuote,
} from './models';
import { AuthError } from '../auth/auth.error';
import { syncFireCatalog } from './catalog';
import { FireNotifications, orderRegisteredTitle } from './notifications.service';

const orderStatusLabel: Record<Order['status'], string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  PREPARING: 'En preparación',
  READY_FOR_PICKUP: 'Listo para retirar',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santo_Domingo' });

function scaled(value: string, scale: number) {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(scale, '0'));
}

function decimalString(value: bigint, scale: number) {
  const digits = value.toString().padStart(scale + 1, '0');
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

const reservationDuration = 15 * 60_000;

function activeHolds(product: Product, now: number, exceptCustomer?: string) {
  return (product.holds ?? []).filter((hold) => hold.expiresAt > now && hold.customerId !== exceptCustomer);
}

function heldQuantity(product: Product, now: number, exceptCustomer?: string) {
  return activeHolds(product, now, exceptCustomer).reduce((sum, hold) => sum + scaled(hold.quantity, 3), 0n);
}

function reservationView(reservation: CheckoutReservation, now: number) {
  return {
    id: reservation.token,
    expiresAt: new Date(reservation.expiresAt).toISOString(),
    remainingMs: Math.max(0, reservation.expiresAt - now),
  };
}

@Injectable()
export class FireDomain {
  constructor(readonly auth: FireAuth, private readonly notifications: FireNotifications) {}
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
      representative: user.name,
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
      unit: { code: unit.code, label: unit.label, quantityScale: p.presentation ? 0 as const : unit.quantityScale },
      category: { code: category.code, label: category.label },
      producer,
      images,
    };
  }
  private visible(p: Profile, user: User | null) {
    return p.approvalStatus === 'approved' && user?.active === true && user.role === 'producer';
  }
  private async publicProduct(tx: UnitOfWork, p: Product, customerId?: string) {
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
    const row = await this.productRecord(tx, p);
    const held = heldQuantity(p, this.auth.now(), customerId);
    if (held) row.stock = stockSchema.parse(decimalString(scaled(p.stock, 3) - held, 3));
    return row;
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
  async adminOverview(context: Context) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const [profiles, products, users] = await Promise.all([
        tx.list<Profile>('profiles'), tx.list<Product>('products'), tx.list<User>('users'),
      ]);
      const producers = { pending: 0, approved: 0, rejected: 0, suspended: 0 };
      const activeProducers = new Set(users.filter((user) => user.active && user.role === 'producer').map((user) => user.id));
      for (const profile of profiles) producers[profile.approvalStatus] += 1;
      const cutoff = this.auth.now() - 7 * 24 * 60 * 60 * 1000;
      return { data: adminOverviewSchema.parse({
        producers,
        activeProducers: profiles.filter((profile) => profile.approvalStatus === 'approved' && activeProducers.has(profile.userId)).length,
        hiddenProducts: products.filter((product) => product.hiddenAt !== null && product.deletedAt === null).length,
        newUsers: users.filter((user) => user.createdAt >= cutoff).length,
      }) };
    });
  }
  async adminUsers(context: Context, query: AdminUserQuery) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const search = query.q ? normalizePlace(query.q) : '';
      const rows = (await tx.list<User>('users', query.role ? [['role', query.role]] : []))
        .filter((user) => (query.active === undefined || query.active === user.active) &&
          (!search || [user.name, user.emailCanonical].some((value) => normalizePlace(value).includes(search))))
        .sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      const page = this.page(rows, query);
      const views = [];
      for (const user of page.data) {
        const profile = user.producerId ? await tx.get<Profile>('profiles', user.producerId) : null;
        views.push(
          toAdminUser({ ...user, createdAt: new Date(user.createdAt), producerProfile: profile }),
        );
      }
      return { data: views, meta: page.meta };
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
      const page = this.page(rows, query);
      const views = [];
      for (const p of page.data) views.push(await this.adminProducerView(tx, p));
      return { data: views, meta: page.meta };
    });
  }
  async adminProducer(context: Context, id: string) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const p = await tx.get<Profile>('profiles', id);
      if (!p) throw new AuthError('NOT_FOUND', 404);
      return { data: await this.adminProducerView(tx, p) };
    });
  }
  private async adminProducerView(tx: UnitOfWork, profile: Profile) {
    const record = await this.profileRecord(tx, profile);
    return toAdminProducer(record, record.representative);
  }
  async moderate(context: Context, id: string, input: ProducerStatusInput) {
    const result = await this.auth.store.run(async (tx) => {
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
      if (input.status === 'approved' || input.status === 'rejected') {
        const approved = input.status === 'approved';
        this.notifications.add(tx, {
          recipientId: p.userId,
          kind: approved ? 'producer_approved' : 'producer_rejected',
          title: approved ? 'Tu cuenta de productor fue aprobada' : 'Tu solicitud de productor fue rechazada',
          detail: approved ? 'Tu finca ya aparece en el mercado.' : input.reason,
          href: '/productor',
        }, true);
      }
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
      return { data: await this.adminProducerView(tx, next) };
    });
    if (input.status === 'approved' || input.status === 'rejected') void this.notifications.flush();
    return result;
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
                ...(input.wholesaleTiers?.length ? { wholesaleTiers: input.wholesaleTiers } : {}),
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
      if (input.minimumQuantity !== undefined && !p.presentation)
        throw this.invalid('minimumQuantity');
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
      if (input.stock !== undefined && scaled(next.stock, 3) < heldQuantity(p, this.auth.now()))
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          fieldErrors: { stock: ['Hay unidades reservadas por clientes. Espera a que termine la reserva para reducir las existencias.'] },
        });
      if (
        next.wholesaleTiers?.length &&
        (!next.presentation || !wholesaleTiersFit(next.wholesaleTiers, next.price, next.minimumQuantity ?? '1'))
      ) throw this.invalid('wholesaleTiers');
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
      if (p.hiddenReason !== null) throw new AuthError('FORBIDDEN', 403);
      if (input.hidden === (p.hiddenAt !== null))
        throw new AuthError('INVALID_TRANSITION', 409);
      const now = this.auth.now();
      const next = {
        ...p,
        hiddenAt: input.hidden ? now : null,
        hiddenReason: null,
        version: p.version + 1,
        updatedAt: now,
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
      const page = this.page(rows, query);
      const views = [];
      for (const p of page.data) views.push(toProductPrivate(await this.productRecord(tx, p)));
      return { data: views, meta: page.meta };
    });
  }
  async hide(context: Context, id: string, input: ProductVisibilityInput) {
    return this.auth.store.run(async (tx) => {
      await this.auth.actor(tx, context, 'admin');
      const p = await tx.get<Product>('products', id);
      if (!p) throw new AuthError('NOT_FOUND', 404);
      if (p.version !== input.version) throw new AuthError('VERSION_CONFLICT', 409);
      if (p.deletedAt !== null) throw new AuthError('RESOURCE_DELETED', 409);
      if (input.hidden ? p.hiddenAt !== null : p.hiddenReason === null)
        throw new AuthError('INVALID_TRANSITION', 409);
      const now = this.auth.now();
      const next = {
        ...p,
        hiddenAt: input.hidden ? now : null,
        hiddenReason: input.hidden ? input.reason! : null,
        version: p.version + 1,
        updatedAt: now,
      };
      tx.put('products', next);
      tx.put<Moderation>('moderation', {
        id: randomUUID(),
        adminUserId: context.user.id,
        productId: id,
        producerId: null,
        action: input.hidden ? 'hide' : 'unhide',
        beforeState: p.hiddenAt === null ? 'not_hidden' : 'hidden',
        afterState: input.hidden ? 'hidden' : 'not_hidden',
        reason: input.reason ?? null,
        createdAt: now,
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
  async producers(query: ProducerSearchQuery) {
    return this.auth.store.run(async (tx) => {
      const rows = (await tx.list<Profile>('profiles', [['approvalStatus', 'approved']]))
        .filter((profile) => matchesProducerFilters(profile, query))
        .sort((a, b) => a.businessName.localeCompare(b.businessName, 'es') || a.id.localeCompare(b.id));
      const visible = [];
      for (const p of rows)
        if (this.visible(p, await tx.get<User>('users', p.userId))) visible.push(p);
      const { data, meta } = this.page(visible, query);
      if (!data.length) return { data: [], meta };
      const stats = this.ratingMap(await tx.list<Order>('orders'));
      const views = [];
      for (const p of data)
        views.push(this.rated(toProducerSummary(await this.profileRecord(tx, p)), stats));
      return { data: views, meta };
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
  async productReviews(id: string, query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const product = await tx.get<Product>('products', id);
      if (!product || !(await this.publicProduct(tx, product))) throw new AuthError('NOT_FOUND', 404);
      const rows = await tx.list<StoredReview>('productReviews', [['productId', id]]);
      rows.sort((a,b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
      const page = this.page(rows, query);
      const distribution = [0, 0, 0, 0, 0];
      for (const row of rows) distribution[row.score - 1] += 1;
      return { ...page, data: page.data.map(row => this.reviewView(row)),
        distribution,
        average: rows.length ? Math.round(rows.reduce((sum,row) => sum + row.score, 0) * 10 / rows.length) / 10 : null };
    });
  }

  private reviewView(row: StoredReview) {
    return productReviewSchema.parse({ productId: row.productId, createdAt: new Date(row.createdAt).toISOString(),
      score: row.score, phrase: row.phrase, comment: row.comment, reply: row.reply });
  }

  async searchProducts(query: ProductSearchQuery) {
    this.requireShopping();
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const term = query.q ? normalize(query.q) : '';
    const location = query.location ? normalize(query.location) : '';
    const selectedPlace = normalizePlace(query.location ?? '');
    const province = dominicanProvinces.find((name) => normalizePlace(name) === selectedPlace);
    const min = query.minPrice ? scaled(query.minPrice, 2) : null;
    const max = query.maxPrice ? scaled(query.maxPrice, 2) : null;
    return this.auth.store.run(async (tx) => {
      const rows = await tx.list<Product>(
        'products',
        query.categoryId ? [['categoryCode', query.categoryId]] : [],
      );
      rows.sort((a, b) => {
        if (query.sort === 'recent') return b.createdAt - a.createdAt || a.id.localeCompare(b.id);
        if (query.sort === 'price_asc' || query.sort === 'price_desc') {
          const difference = Number(scaled(a.price, 2) - scaled(b.price, 2));
          return difference * (query.sort === 'price_asc' ? 1 : -1) || a.id.localeCompare(b.id);
        }
        return a.name.localeCompare(b.name, 'es') || a.id.localeCompare(b.id);
      });
      const now = this.auth.now();
      const candidates = rows.filter((p) => {
        if (p.hiddenAt !== null || p.deletedAt !== null || !p.imageAssetIds.length) return false;
        const price = scaled(p.price, 2);
        if ((min !== null && price < min) || (max !== null && price > max)) return false;
        const stock = scaled(p.stock, 3) - heldQuantity(p, now);
        const availability = stock === 0n
          ? 'sold_out'
          : p.minimumQuantity && stock < scaled(p.minimumQuantity, 3)
            ? 'below_minimum'
            : 'available';
        return !query.availability || availability === query.availability;
      });
      const profileIds = [...new Set(candidates.map((p) => p.producerId))];
      await tx.prefetch('profiles', profileIds);
      const profiles = (await Promise.all(profileIds.map((id) => tx.get<Profile>('profiles', id))))
        .filter((profile) => profile !== null);
      await tx.prefetch('users', profiles.map((profile) => profile.userId));
      await tx.prefetch('units', candidates.map((product) => product.unitCode));
      await tx.prefetch('categories', candidates.map((product) => product.categoryCode));
      await tx.prefetch('media', [
        ...candidates.flatMap((product) => product.imageAssetIds),
        ...profiles.flatMap((profile) => profile.photoAssetId ? [profile.photoAssetId] : []),
      ]);
      const views = [];
      for (const p of candidates) {
        const matchesProduct = !term || normalize(`${p.name} ${p.description}`).includes(term);
        if (location || !matchesProduct) {
          const profile = await tx.get<Profile>('profiles', p.producerId);
          if (!profile) continue;
          if (province && provinceForLocation(profile.location) !== province) continue;
          if (!province && location && !normalize(profile.location).includes(location)) continue;
          if (!matchesProduct && !normalize(profile.businessName).includes(term)) continue;
        }
        const row = await this.publicProduct(tx, p);
        if (row) views.push(toProductPublic(row));
      }
      return this.page(views, query);
    });
  }
  async wholesaleQuotes(context: Context, query: PaginationQuery) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context);
      const filter: [string, string] = actor.user.role === 'client'
        ? ['customerId', actor.user.id]
        : ['producerId', actor.profile?.id ?? ''];
      if (actor.user.role !== 'client' && (actor.user.role !== 'producer' || !actor.profile))
        throw new AuthError('FORBIDDEN', 403);
      const rows = await tx.list<WholesaleQuote>('wholesaleQuotes', [filter]);
      rows.sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
      const page = this.page(rows, query);
      return { ...page, data: page.data.map((row) => this.wholesaleView(row)) };
    });
  }

  async requestWholesaleQuote(context: Context, input: WholesaleQuoteRequest) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const product = await tx.get<Product>('products', input.productId);
      const row = product && await this.publicProduct(tx, product);
      if (!product || !row) throw new AuthError('NOT_FOUND', 404);
      const quantity = this.stock(input.quantity, row.unit.quantityScale);
      const existing = await tx.list<WholesaleQuote>('wholesaleQuotes', [['customerId', user.id]]);
      const pending = existing.find((quote) => quote.productId === product.id && !quote.offer);
      if (pending) throw new AuthError('INVALID_TRANSITION', 409);
      const producer = await tx.get<Profile>('profiles', product.producerId);
      if (!producer) throw new AuthError('NOT_FOUND', 404);
      const quote: WholesaleQuote = {
        id: randomUUID(),
        customerId: user.id,
        producerId: product.producerId,
        productId: product.id,
        productName: product.name,
        businessName: producer.businessName,
        customerName: user.name,
        quantity,
        unit: row.unit.label,
        note: input.note,
        createdAt: this.auth.now(),
        offer: null,
      };
      tx.put('wholesaleQuotes', quote);
      this.notifications.add(tx, {
        recipientId: producer.userId,
        kind: 'quote_requested',
        title: 'Solicitud de cotización',
        detail: product.name,
        href: `/cotizaciones?solicitud=${quote.id}`,
      });
      return { data: this.wholesaleView(quote) };
    });
  }

  async wholesaleQuote(context: Context, id: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context);
      const quote = await tx.get<WholesaleQuote>('wholesaleQuotes', id);
      if (!quote || (actor.user.role === 'client'
        ? actor.user.id !== quote.customerId
        : actor.user.role !== 'producer' || actor.profile?.id !== quote.producerId))
        throw new AuthError('NOT_FOUND', 404);
      return { data: this.wholesaleView(quote) };
    });
  }

  async answerWholesaleQuote(context: Context, id: string, offer: WholesaleQuoteOffer) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', true);
      const quote = await tx.get<WholesaleQuote>('wholesaleQuotes', id);
      if (!quote || quote.producerId !== actor.profile!.id) throw new AuthError('NOT_FOUND', 404);
      if (actor.profile!.approvalStatus !== 'approved') throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
      if (quote.offer) throw new AuthError('INVALID_TRANSITION', 409);
      if (offer.deliveryDate < localDate.format(this.auth.now())) throw this.invalid('deliveryDate');
      const next = { ...quote, offer };
      tx.put('wholesaleQuotes', next);
      this.notifications.add(tx, {
        recipientId: quote.customerId,
        kind: 'quote_answered',
        title: 'Cotización respondida',
        detail: quote.productName,
        href: `/cotizaciones?solicitud=${quote.id}`,
      });
      return { data: this.wholesaleView(next) };
    });
  }

  private wholesaleView(quote: WholesaleQuote) {
    return wholesaleQuoteSchema.parse({ ...quote, createdAt: new Date(quote.createdAt).toISOString() });
  }

  private salesSummary(orders: Order[], period: SalesPeriod) {
    const today = localDate.format(this.auth.now());
    const start = new Date(today + 'T00:00:00Z');
    if (period === 'week') start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    else if (period === 'month') start.setUTCDate(1);
    else start.setUTCMonth(0, 1);
    const firstDate = start.toISOString().slice(0, 10);
    const totals = new Map<string, { name: string; orders: number; cents: bigint }>();
    const buckets = new Map<string, bigint>();
    for (const cursor = new Date(start); cursor.toISOString().slice(0, 10) <= today;) {
      const date = cursor.toISOString().slice(0, 10);
      buckets.set(date, 0n);
      if (period === 'year') cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      else cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    let revenue = 0n;
    let delivered = 0;
    for (const order of orders) {
      if (order.status !== 'DELIVERED') continue;
      const date = localDate.format(order.history.find(event => event.status === 'DELIVERED')?.at ?? order.updatedAt);
      if (date < firstDate || date > today) continue;
      const bucket = period === 'year' ? date.slice(0, 7) + '-01' : date;
      delivered++;
      for (const line of order.lines) {
        const item = totals.get(line.productId) ?? { name: line.name, orders: 0, cents: 0n };
        const amount = scaled(line.subtotal, 2);
        item.orders++;
        item.cents += amount;
        totals.set(line.productId, item);
        revenue += amount;
        buckets.set(bucket, (buckets.get(bucket) ?? 0n) + amount);
      }
    }
    const topProducts = [...totals.entries()].sort(([idA,a], [idB,b]) =>
      b.orders - a.orders || (a.cents === b.cents ? idA.localeCompare(idB) : a.cents > b.cents ? -1 : 1)
    ).slice(0, 5).map(([productId,item]) => ({
      productId, name: item.name, orders: item.orders, revenue: decimalString(item.cents, 2),
    }));
    return { revenue: decimalString(revenue, 2), delivered, topProducts,
      series: [...buckets].map(([date, amount]) => ({ date, revenue: decimalString(amount, 2) })),
    };
  }

  async producerOverview(context: Context, period: SalesPeriod = 'month') {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      const rows = await tx.list<Product>('products', [['producerId', actor.profile!.id]]);
      const orders = await tx.list<Order>('orders', [['producerId', actor.profile!.id]]);
      const active = rows.filter((p) => p.deletedAt === null && p.hiddenAt === null);
      const rated = orders.filter((order) => order.rating);
      const ratingCount = rated.length;
      const sales = this.salesSummary(orders, period);
      const photos = new Map(rows.map((p) => [p.id, p.imageAssetIds[0]]));
      return {
        data: {
          businessName: actor.profile!.businessName,
          approvalStatus: actor.profile!.approvalStatus,
          sales: { ...sales, topProducts: sales.topProducts.map((item) => ({
            ...item, photo: photos.get(item.productId) ? `/api/v1/media/${photos.get(item.productId)}` : null,
          })) },
          active: active.length,
          soldOut: active.filter((p) => p.stock === '0').length,
          pendingOrders: orders.filter((order) => order.status === 'PENDING').length,
          lowStock: active.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= 5)
            .sort((a, b) => Number(a.stock) - Number(b.stock) || a.id.localeCompare(b.id))
            .slice(0, 5).map(({ id, name, stock }) => ({ id, name, stock })),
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
        const row = p ? await this.publicProduct(tx, p, user.id) : null;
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
  async changeCart(context: Context, productId: string, quantity?: string, increment = false) {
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
      const row = product ? await this.publicProduct(tx, product, user.id) : null;
      if (!row) throw new AuthError('NOT_FOUND', 404);
      const index = items.findIndex((item) => item.productId === productId);
      let selection = checkQuantitySelection(
        quantity,
        row.stock,
        row.unit.quantityScale,
        row.minimumQuantity,
      );
      if (!selection.valid) throw this.invalid('quantity');
      if (increment && index >= 0) {
        const total = scaled(items[index].quantity, 3) + scaled(selection.quantity, 3);
        const requested = stockSchema.safeParse(decimalString(total, 3));
        if (!requested.success) throw this.invalid('quantity');
        selection = checkQuantitySelection(requested.data, row.stock, row.unit.quantityScale, row.minimumQuantity);
        if (!selection.valid) throw this.invalid('quantity');
      }
      if (index < 0 && items.length >= 50) throw this.invalid('cart');
      const item = { productId, producerId: row.producerId, quantity: selection.quantity };
      const next =
        index < 0 ? [...items, item] : items.map((previous, i) => (i === index ? item : previous));
      tx.put<Cart>('carts', { id: user.id, items: next });
    });
  }

  async deliverySettings(context: Context, options?: DeliveryOption[]) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer', !!options);
      const profile = actor.profile!;
      if (options) {
        tx.put<DeliverySettings>('deliverySettings', { id: profile.id, options });
        return { data: { options } };
      }
      const settings = await tx.get<DeliverySettings>('deliverySettings', profile.id);
      return { data: { options: settings?.options ?? [{
        id: profile.id, mode: 'pickup', place: profile.location || 'Por coordinar con el productor',
      }] } };
    });
  }

  private async quote(
    tx: UnitOfWork, cart: Cart | null, customerId: string, producerId: string, deliveryOptionId?: string, directItem?: DirectItem,
    includeCustomerHold = true,
  ) {
    const items = directItem ? [directItem] : (cart?.items ?? [])
      .filter((item) => item.producerId === producerId)
      .sort((a, b) => a.productId.localeCompare(b.productId));
    if (!items.length) throw new AuthError('CHECKOUT_EMPTY', 409);

    const lines: CheckoutSummary['lines'] = [];
    const stockUpdates: { product: Product; stock: string; quantity: string }[] = [];
    let total = 0n;
    let businessName = '';
    let pounds: bigint | null = 0n;
    const producer = await tx.get<Profile>('profiles', producerId);
    if (!producer) throw new AuthError('CHECKOUT_UNAVAILABLE', 409);
    for (const item of items) {
      const product = await tx.get<Product>('products', item.productId);
      const row = product?.producerId === producerId
        ? await this.publicProduct(tx, product, includeCustomerHold ? customerId : undefined)
        : null;
      if (!row || !product) throw new AuthError('CHECKOUT_UNAVAILABLE', 409);
      const selection = checkQuantitySelection(
        item.quantity,
        row.stock,
        row.unit.quantityScale,
        row.minimumQuantity,
      );
      if (!selection.valid) throw new AuthError('CHECKOUT_STOCK', 409, undefined, row.stock);
      const quantity = scaled(selection.quantity, 3);
      if (pounds !== null) {
        if (!row.presentation && row.unit.code === 'libra') pounds += quantity;
        else if (!row.presentation && row.unit.code === 'quintal') pounds += quantity * 100n;
        else pounds = null;
      }
      // Half up per line. Prices are centavos and quantities are thousandths.
      const unitPrice = purchaseUnitPrice(row.price, row.wholesaleTiers, selection.quantity);
      const cents = purchaseSubtotal(unitPrice, selection.quantity);
      total += cents;
      businessName = row.producer.businessName;
      lines.push({
        productId: product.id,
        name: row.name,
        unit: row.unit,
        quantity: selection.quantity,
        unitPrice,
        subtotal: decimalString(cents, 2),
        ...(row.presentation ? { presentation: row.presentation } : {}),
      });
      stockUpdates.push({
        product,
        quantity: selection.quantity,
        stock: stockSchema.parse(decimalString(scaled(product.stock, 3) - quantity, 3)),
      });
    }
    const settings = await tx.get<DeliverySettings>('deliverySettings', producerId);
    const deliveryOptions: QuotedDelivery[] = [];
    for (const option of settings?.options ?? []) {
      if (option.mode !== 'pickup' && option.rateType === 'pound' && pounds === null) continue;
      const cents = option.mode === 'pickup'
        ? 0n
        : option.rateType === 'zone'
          ? scaled(option.rate, 2)
          : (scaled(option.rate, 2) * pounds! + 500n) / 1000n;
      deliveryOptions.push({ id: option.id, mode: option.mode, place: option.place, cost: decimalString(cents, 2) });
    }
    if (!settings) deliveryOptions.push({
      id: null, mode: 'pickup', place: producer.location || 'Por coordinar con el productor', cost: '0.00',
    });
    const delivery = deliveryOptionId
      ? deliveryOptions.find((option) => option.id === deliveryOptionId)
      : deliveryOptions[0];
    if (!delivery) throw new AuthError('CHECKOUT_DELIVERY', 409);
    const summary: CheckoutSummary = {
      producerId,
      businessName,
      currency: 'DOP',
      fulfillment: delivery.mode,
      pickupCost: '0.00',
      delivery,
      lines,
      subtotal: decimalString(total, 2),
      total: decimalString(total + scaled(delivery.cost, 2), 2),
    };
    const selection = digest(JSON.stringify([!!directItem, lines.map(({ productId, quantity }) => [productId, quantity])]));
    return { summary, stockUpdates, deliveryOptions, delivery, producer, selection, summaryVersion: digest(JSON.stringify([customerId, summary])) };
  }

  async checkoutQuote(context: Context, producerId: string, deliveryOptionId?: string, directItem?: DirectItem) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const { summary, summaryVersion, deliveryOptions, selection } = await this.quote(
        tx,
        directItem ? null : await tx.get<Cart>('carts', user.id),
        user.id,
        producerId,
        deliveryOptionId,
        directItem,
      );
      const held = await tx.get<CheckoutReservation>('checkoutReservations', `${user.id}_${producerId}`);
      const reservation = held && held.selection === selection && held.expiresAt > this.auth.now()
        ? reservationView(held, this.auth.now()) : undefined;
      return { data: { ...summary, summaryVersion, deliveryOptions, reservation } };
    });
  }

  async reserve(context: Context, producerId: string, input: ReservationInput) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const id = `${user.id}_${producerId}`;
      const previous = await tx.get<CheckoutReservation>('checkoutReservations', id);
      const cart = input.directItem ? null : await tx.get<Cart>('carts', user.id);
      const quote = await this.quote(tx, cart, user.id, producerId, input.deliveryOptionId, input.directItem);
      if (quote.summaryVersion !== input.summaryVersion) throw new AuthError('CHECKOUT_CHANGED', 409);
      const now = this.auth.now();
      const active = previous && previous.expiresAt > now ? previous : null;
      if (active?.selection === quote.selection) return { data: reservationView(active, now) };

      const productIds = quote.summary.lines.map((line) => line.productId);
      const reservation: CheckoutReservation = {
        id, token: randomUUID(), selection: quote.selection, productIds,
        expiresAt: active?.expiresAt ?? now + reservationDuration,
      };
      for (const oldId of active?.productIds ?? []) {
        if (productIds.includes(oldId)) continue;
        const product = await tx.get<Product>('products', oldId);
        if (product) tx.put('products', { ...product, holds: activeHolds(product, now, user.id) });
      }
      for (const { product, quantity } of quote.stockUpdates) {
        const holds = activeHolds(product, now, user.id);
        holds.push({ customerId: user.id, quantity, expiresAt: reservation.expiresAt });
        tx.put('products', { ...product, holds });
      }
      tx.put('checkoutReservations', reservation);
      return { data: reservationView(reservation, now) };
    });
  }

  async checkout(context: Context, input: CheckoutInput) {
    this.requireShopping();
    const fingerprint = digest(
      JSON.stringify([
        input.producerId, input.summaryVersion, input.paymentAction,
        ...(input.reservationId ? ['reservation', input.reservationId] : []),
        ...(input.directItem ? ['direct', input.directItem.productId, input.directItem.quantity] : []),
        ...(input.deliveryOptionId || input.deliveryAddress
          ? [input.deliveryOptionId ?? null, input.deliveryAddress ?? null]
          : []),
      ]),
    );
    const response = await this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context, 'client');
      const attemptId = `${user.id}_${input.idempotencyKey}`;
      const previous = await tx.get<CheckoutAttempt>('checkoutAttempts', attemptId);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new AuthError('IDEMPOTENCY_CONFLICT', 409);
        return { data: previous.result };
      }
      const cart = input.directItem ? null : await tx.get<Cart>('carts', user.id);
      const reservation = input.reservationId
        ? await tx.get<CheckoutReservation>('checkoutReservations', `${user.id}_${input.producerId}`)
        : null;
      if (input.reservationId && (!reservation || reservation.token !== input.reservationId || reservation.expiresAt <= this.auth.now()))
        throw new AuthError('CHECKOUT_RESERVATION_EXPIRED', 409);
      const { summary, summaryVersion, stockUpdates, delivery, producer, selection } = await this.quote(
        tx,
        cart,
        user.id,
        input.producerId,
        input.deliveryOptionId,
        input.directItem,
        !!reservation,
      );
      if (summaryVersion !== input.summaryVersion) throw new AuthError('CHECKOUT_CHANGED', 409);
      if (delivery.mode !== 'pickup' && !input.deliveryAddress)
        throw this.invalid('deliveryAddress');
      if (delivery.mode === 'pickup' && input.deliveryAddress)
        throw this.invalid('deliveryAddress');

      const now = this.auth.now();
      if (reservation && (reservation.selection !== selection || reservation.expiresAt <= now))
        throw new AuthError('CHECKOUT_RESERVATION_EXPIRED', 409);
      if (reservation) tx.put('checkoutReservations', { ...reservation, expiresAt: 0, productIds: [] });
      let result: CheckoutResult = { outcome: 'declined' };
      if (input.paymentAction === 'approve') {
        const orderId = randomUUID();
        tx.put<Order>('orders', {
          ...summary,
          delivery,
          ...(input.deliveryAddress ? { deliveryAddress: input.deliveryAddress } : {}),
          id: orderId,
          customerId: user.id,
          status: 'PENDING',
          payment: { mode: 'simulated', status: 'approved' },
          history: [{ status: 'PENDING', actorId: user.id, at: now }],
          createdAt: now,
          updatedAt: now,
        });
        if (cart && !input.directItem) tx.put<Cart>('carts', {
          id: user.id,
          items: cart.items.filter((item) => item.producerId !== input.producerId),
        });
        this.notifications.add(tx, {
          recipientId: producer.userId,
          kind: 'order_created',
          title: 'Nuevo pedido',
          detail: `Recibiste un pedido por RD$ ${summary.total}.`,
          href: `/productor/pedidos/${orderId}`,
        }, true);
        this.notifications.add(tx, {
          recipientId: user.id,
          kind: 'payment_approved',
          title: orderRegisteredTitle,
          detail: `${summary.businessName} · Total del pedido RD$ ${summary.total}`,
          href: `/cuenta/pedidos/${orderId}`,
        }, true);
        result = { outcome: 'approved', orderId, total: summary.total };
      }
      if (reservation || result.outcome === 'approved') {
        for (const { product, stock } of stockUpdates) {
          const holds = activeHolds(product, now, reservation ? user.id : undefined);
          tx.put<Product>('products', {
            ...product, holds,
            ...(result.outcome === 'approved' ? { stock, version: product.version + 1, updatedAt: now } : {}),
          });
        }
      }
      tx.put<CheckoutAttempt>('checkoutAttempts', {
        id: attemptId,
        fingerprint,
        result,
        createdAt: now,
      });
      return { data: result };
    });
    if (response.data.outcome === 'approved') void this.notifications.flush();
    return response;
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
        reviews: order.receivedAt ? (await tx.list<StoredReview>('productReviews', [['orderId', order.id]])).map(row => this.reviewView(row)) : [],
        rating: order.rating ?? null,
        receivedAt: order.receivedAt === undefined ? null : new Date(order.receivedAt).toISOString(),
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
      const open = new Set(['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'SHIPPED']);
      const dated = (await tx.list<Order>('orders', [filter])).filter((order) =>
        (!query.date || localDate.format(order.createdAt) === query.date),
      );
      const openCount = dated.filter((order) => open.has(order.status)).length;
      const orders = dated.filter((order) =>
        (!query.status || order.status === query.status) &&
        (query.view === 'open'
          ? open.has(order.status)
          : query.view === 'done'
            ? !open.has(order.status)
            : true),
      );
      orders.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
      const page = this.page(orders, query);
      return orderListSchema.parse({
        ...page,
        counts: { all: dated.length, open: openCount, done: dated.length - openCount },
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

  async savePickup(context: Context, id: string, pickupNote: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      const order = await this.ownedOrder(tx, actor, 'producer', id);
      if (actor.profile!.approvalStatus !== 'approved') throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
      if (order.status !== 'PREPARING' || order.fulfillment !== 'pickup') throw new AuthError('INVALID_TRANSITION', 409);
      const next = { ...order, pickupNote, updatedAt: this.auth.now() };
      tx.put('orders', next);
      return this.orderDetail(tx, next);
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
      const nextStatus = order.status === 'PREPARING' && order.fulfillment !== 'pickup'
        ? 'SHIPPED' : nextOrderStatus[order.status];
      if (cancelling && order.status === 'CANCELLED') return this.orderDetail(tx, order);
      if (
        cancelling
          ? order.status !== 'PENDING'
          : role !== 'producer' || nextStatus !== input.status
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
      const producer = role === 'client' ? await tx.get<Profile>('profiles', order.producerId) : null;
      const recipientId = role === 'producer' ? order.customerId : producer?.userId;
      if (recipientId)
        this.notifications.add(tx, {
          recipientId,
          kind: 'order_status',
          title: `Pedido ${orderStatusLabel[next.status].toLowerCase()}`,
          detail: order.businessName,
          href: role === 'producer' ? `/cuenta/pedidos/${id}` : `/productor/pedidos/${id}`,
        });
      return this.orderDetail(tx, next);
    });
  }

  async reviewProduct(context: Context, id: string, productId: string, input: ProductReviewInput) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'client');
      const order = await this.ownedOrder(tx, actor, 'client', id);
      if (order.status !== 'DELIVERED' || !order.receivedAt) throw new AuthError('INVALID_TRANSITION', 409);
      const line = order.lines.find(item => item.productId === productId);
      if (!line) throw new AuthError('NOT_FOUND', 404);
      const key = id + '_' + productId;
      const previous = await tx.get<StoredReview>('productReviews', key);
      if (previous) {
        if (previous.score === input.score && previous.phrase === input.phrase && previous.comment === input.comment)
          return { data: this.reviewView(previous) };
        throw new AuthError('INVALID_TRANSITION', 409);
      }
      const row: StoredReview = { ...input, id: key, orderId: id, productId, createdAt: this.auth.now(), reply: null };
      tx.put('productReviews', row);
      const producer = await tx.get<Profile>('profiles', order.producerId);
      if (producer) this.notifications.add(tx, { recipientId: producer.userId, kind: 'review',
        title: 'Nueva reseña de ' + line.name, href: '/productor/pedidos/' + id });
      return { data: this.reviewView(row) };
    });
  }

  async replyToReview(context: Context, id: string, productId: string, reply: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'producer');
      await this.ownedOrder(tx, actor, 'producer', id);
      if (actor.profile!.approvalStatus !== 'approved') throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
      const review = await tx.get<StoredReview>('productReviews', id + '_' + productId);
      if (!review) throw new AuthError('NOT_FOUND', 404);
      const next = { ...review, reply };
      tx.put('productReviews', next);
      return { data: this.reviewView(next) };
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
      if (order.receivedAt === undefined) throw new AuthError('INVALID_TRANSITION', 409);
      const next: Order = { ...order, rating: score, updatedAt: this.auth.now() };
      tx.put<Order>('orders', next);
      const producer = await tx.get<Profile>('profiles', order.producerId);
      if (producer) this.notifications.add(tx, {
        recipientId: producer.userId, kind: 'review', title: 'Nueva valoración',
        detail: `El cliente calificó el pedido con ${score} de 5.`,
        href: `/productor/pedidos/${id}`,
      });
      return this.orderDetail(tx, next);
    });
  }

  async confirmReceipt(context: Context, id: string) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, 'client');
      const order = await this.ownedOrder(tx, actor, 'client', id);
      if (order.status !== 'DELIVERED') throw new AuthError('INVALID_TRANSITION', 409);
      if (order.receivedAt !== undefined) return this.orderDetail(tx, order);
      const producer = await tx.get<Profile>('profiles', order.producerId);
      const now = this.auth.now();
      const next = { ...order, receivedAt: now, updatedAt: now };
      tx.put<Order>('orders', next);
      if (producer) this.notifications.add(tx, {
        recipientId: producer.userId, kind: 'order_received', title: 'Recepción confirmada',
        href: `/productor/pedidos/${id}`,
      });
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
            counterpartId: role === 'client' ? order.producerId : order.customerId,
            chatUnseen,
            title:
              role === 'client' ? order.businessName : (names.get(order.customerId) ?? 'Cliente'),
            status: order.status,
            closed: order.status === 'DELIVERED' || order.status === 'CANCELLED',
            preview: message ? (text.length > 80 ? `${text.slice(0, 79)}…` : text || 'Imagen') : null,
            from: message?.role ?? null,
            at: new Date(message?.createdAt ?? order.updatedAt).toISOString(),
            unseen: chatUnseen || statusUnseen,
          };
        })
        .sort((a, b) => b.at.localeCompare(a.at) || a.orderId.localeCompare(b.orderId));
      return inboxSchema.parse({ data });
    });
  }

  async markSeen(context: Context, role: 'client' | 'producer', id: string, lastMessageId?: string | null) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      const order = await this.ownedOrder(tx, actor, role, id);
      const rows = await tx.list<OrderMessage>('orderMessages', [['orderId', id]]);
      const eventAt = order.history.reduce((max, event) => Math.max(max, event.at), 0);
      const displayed = lastMessageId ? rows.find(row => row.id === lastMessageId) : null;
      if (lastMessageId && !displayed) throw this.invalid('lastMessageId');
      const at = lastMessageId === undefined
        ? rows.reduce((at, row) => Math.max(at, row.createdAt), eventAt)
        : displayed?.createdAt ?? 0;
      const current = await tx.get<InboxCursor>('inboxCursors', actor.user.id);
      const seen = { ...(current?.seen ?? {}) };
      await this.notifications.readChat(tx, actor.user.id, (role === 'client' ? '/cuenta/mensajes/' : '/productor/mensajes/') + id, at);
      if ((seen[id] ?? 0) >= at) return;
      seen[id] = at;
      tx.put<InboxCursor>('inboxCursors', { id: actor.user.id, seen });
    });
  }

  async orderMessages(context: Context, role: 'client' | 'producer', id: string, limit?: number) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const actor = await this.auth.actor(tx, context, role);
      await this.ownedOrder(tx, actor, role, id);
      const rows = (await tx.list<OrderMessage>('orderMessages', [['orderId', id]])).sort(
        (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
      );
      return orderMessageListSchema.parse({
        data: (limit ? rows.slice(-limit) : rows).map((message) => this.messageView(message)),
        hasEarlier: !!limit && rows.length > limit,
      });
    });
  }

  async authorizeOrderMessageUpload(context: Context, id: string) {
    this.requireShopping();
    const role = context.user.role;
    if (role !== 'client' && role !== 'producer') throw new AuthError('FORBIDDEN', 403);
    await this.auth.store.run((tx) => this.writableOrderThread(tx, context, role, id));
  }

  private async writableOrderThread(
    tx: UnitOfWork, context: Context, role: 'client' | 'producer', id: string,
  ) {
    const actor = await this.auth.actor(tx, context, role);
    if (role === 'producer' && actor.profile!.approvalStatus !== 'approved')
      throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
    const order = await this.ownedOrder(tx, actor, role, id);
    if (order.status === 'DELIVERED' || order.status === 'CANCELLED')
      throw new AuthError('INVALID_TRANSITION', 409);
    return { actor, order };
  }

  async createOrderMessage(
    context: Context,
    role: 'client' | 'producer',
    id: string,
    input: OrderMessageInput,
  ) {
    this.requireShopping();
    return this.auth.store.run(async (tx) => {
      const { actor, order } = await this.writableOrderThread(tx, context, role, id);
      const image = input.imageId ? await tx.get<Media>('media', input.imageId) : null;
      if (input.imageId && (
        !image || image.purpose !== 'order_message' || image.state !== 'ready' ||
        image.ownerUserId !== actor.user.id || image.association || image.orderId !== id ||
        (image.expiresAt !== null && image.expiresAt <= this.auth.now())
      )) throw this.invalid('imageId');
      const existing = await tx.list<OrderMessage>('orderMessages', [['orderId', id]]);
      const latest = existing.reduce((max, message) => Math.max(max, message.createdAt), 0);
      const message: OrderMessage = {
        id: randomUUID(),
        orderId: id,
        authorName: actor.user.name,
        role,
        text: input.text,
        ...(image ? { imageId: image.id } : {}),
        createdAt: Math.max(this.auth.now(), latest + 1),
      };
      tx.put('orderMessages', message);
      if (image) tx.put<Media>('media', {
        ...image, association: { kind: 'order_message', id: message.id }, expiresAt: null,
      });
      const producer = role === 'client' ? await tx.get<Profile>('profiles', order.producerId) : null;
      const recipientId = role === 'producer' ? order.customerId : producer?.userId;
      if (recipientId) await this.notifications.message(tx, recipientId, actor.user.id, message.authorName,
        (role === 'producer' ? '/cuenta/mensajes/' : '/productor/mensajes/') + id, message.createdAt);
      return { data: orderMessageSchema.parse(this.messageView(message)) };
    });
  }

  private messageView(message: OrderMessage) {
    return {
      ...message,
      ...(message.imageId ? { image: { id: message.imageId, url: `/api/v1/media/${message.imageId}` } } : {}),
      createdAt: new Date(message.createdAt).toISOString(),
    };
  }
}
