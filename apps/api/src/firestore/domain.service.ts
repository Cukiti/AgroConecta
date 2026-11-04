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
  type ProfileUpdateInput,
  type ProducerStatusInput,
  type ProductCreateInput,
  type ProductUpdateInput,
  type ProductVisibilityInput,
  type PaginationQuery,
  type AdminProducerQuery,
  type AdminProductQuery,
} from '@agroconecta/contracts';
import { FireAuth } from './auth.service';
import type { UnitOfWork } from './store';
import type { User, Profile, Product, Media, Category, Unit, Moderation, Context } from './models';
import { AuthError } from '../auth/auth.error';
import { syncFireCatalog } from './catalog';
@Injectable()
export class FireDomain {
  constructor(readonly auth: FireAuth) {}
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
        unit = await tx.get<Unit>('units', input.unitCode);
      if (!category?.active) throw this.invalid('categoryCode');
      if (!unit?.active) throw this.invalid('unitCode');
      const stock = this.stock(input.stock, unit.quantityScale);
      await this.associations(tx, actor.user.id, input.imageAssetIds);
      const now = this.auth.now(),
        p: Product = {
          ...input,
          id: randomUUID(),
          producerId: actor.profile!.id,
          quantityScale: unit.quantityScale,
          stock,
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
  async producers(query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const rows = (await tx.list<Profile>('profiles', [['approvalStatus', 'approved']])).sort(
        (a, b) => a.businessName.localeCompare(b.businessName, 'es') || a.id.localeCompare(b.id),
      );
      const views = [];
      for (const p of rows)
        if (this.visible(p, await tx.get<User>('users', p.userId)))
          views.push(toProducerSummary(await this.profileRecord(tx, p)));
      return this.page(views, query);
    });
  }
  async producer(id: string) {
    return this.auth.store.run(async (tx) => {
      const p = await tx.get<Profile>('profiles', id);
      if (!p || !this.visible(p, await tx.get<User>('users', p.userId)))
        throw new AuthError('NOT_FOUND', 404);
      return { data: toProducerPublic(await this.profileRecord(tx, p)) };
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
}
