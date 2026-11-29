import { Injectable } from '@nestjs/common';
import {
  paginationMeta,
  publicProducerWhere,
  publicProductWhere,
  toProducerSummary,
  toProducerPublic,
  toProductSummary,
  toProductPublic,
  matchesProducerFilters,
  type PaginationQuery,
  type ProducerSearchQuery,
} from '@agroconecta/contracts';
import { PrismaService } from '../prisma.service';
import { AuthError } from '../auth/auth.error';
const producerWhere = { ...publicProducerWhere, user: { active: true, role: 'producer' as const } };
const productWhere = {
  ...publicProductWhere,
  producer: producerWhere,
  images: { some: {}, every: { media: { state: 'ready' as const, purpose: 'product' as const } } },
};
const producerInclude = { photo: true, user: true } as const;
const productInclude = {
  unit: true,
  category: true,
  images: { include: { media: true }, orderBy: { position: 'asc' as const } },
  producer: { include: { user: true } },
} as const;

@Injectable()
export class PublicCatalogService {
  constructor(private readonly db: PrismaService) {}
  async producers(query: ProducerSearchQuery) {
    return this.db.$transaction(
      async (tx) => {
        const offset = (query.page - 1) * query.pageSize;
        if (query.q || query.province) {
          const candidates = await tx.producerProfile.findMany({
            where: producerWhere,
            select: { id: true, businessName: true, location: true },
            orderBy: [{ businessName: 'asc' }, { id: 'asc' }],
          });
          const matches = candidates.filter((profile) => matchesProducerFilters(profile, query));
          const ids = matches.slice(offset, offset + query.pageSize).map(({ id }) => id);
          const rows = ids.length ? await tx.producerProfile.findMany({
            where: { ...producerWhere, id: { in: ids } },
            include: producerInclude,
            orderBy: [{ businessName: 'asc' }, { id: 'asc' }],
          }) : [];
          return {
            data: rows.map(toProducerSummary),
            meta: paginationMeta(query.page, query.pageSize, matches.length),
          };
        }
        const total = await tx.producerProfile.count({ where: producerWhere });
        const rows =
          offset >= total
            ? []
            : await tx.producerProfile.findMany({
                where: producerWhere,
                include: producerInclude,
                orderBy: [{ businessName: 'asc' }, { id: 'asc' }],
                skip: offset,
                take: query.pageSize,
              });
        return {
          data: rows.map(toProducerSummary),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async producer(id: string) {
    const row = await this.db.producerProfile.findFirst({
      where: { id, ...producerWhere },
      include: producerInclude,
    });
    if (!row) throw new AuthError('NOT_FOUND', 404);
    return { data: toProducerPublic(row) };
  }
  async products(id: string, query: PaginationQuery) {
    return this.db.$transaction(
      async (tx) => {
        if (
          !(await tx.producerProfile.findFirst({
            where: { id, ...producerWhere },
            select: { id: true },
          }))
        )
          throw new AuthError('NOT_FOUND', 404);
        const where = { ...productWhere, producerId: id };
        const total = await tx.product.count({ where });
        const offset = (query.page - 1) * query.pageSize;
        const rows =
          offset >= total
            ? []
            : await tx.product.findMany({
                where,
                include: productInclude,
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                skip: offset,
                take: query.pageSize,
              });
        return {
          data: rows.map(toProductSummary),
          meta: paginationMeta(query.page, query.pageSize, total),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async product(id: string) {
    const row = await this.db.product.findFirst({
      where: { id, ...productWhere },
      include: productInclude,
    });
    if (!row) throw new AuthError('NOT_FOUND', 404);
    return { data: toProductPublic(row) };
  }
}
