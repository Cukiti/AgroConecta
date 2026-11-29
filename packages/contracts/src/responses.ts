import {
  z,
  uuidSchema,
  roleSchema,
  approvalStatusSchema,
  priceSchema,
  stockSchema,
  wholesaleTiersSchema,
  type WholesaleTier,
  versionSchema,
  presentationSchema,
} from './inputs';
import {
  deriveProductVisibility,
  isProducerPublic,
  type ProducerVisibility,
  type ProductVisibility,
} from './policies';

const mediaSchema = z.object({ id: uuidSchema, url: z.string() });
const categorySchema = z.object({ code: z.string(), label: z.string() });
const unitSchema = categorySchema.extend({ quantityScale: z.union([z.literal(0), z.literal(3)]) });
export const producerSummarySchema = z.object({
  id: uuidSchema,
  businessName: z.string(),
  location: z.string(),
  photo: mediaSchema.nullable(),
  ratingAverage: z.number().min(1).max(5).nullable().optional(),
  ratingCount: z.number().int().nonnegative().optional(),
});
export const producerPublicSchema = producerSummarySchema.extend({
  description: z.string(),
  publicContact: z.string().nullable(),
  memberSince: z.iso.datetime().optional(),
});
export const producerPrivateSchema = producerPublicSchema.extend({
  version: versionSchema,
  approvalStatus: approvalStatusSchema,
});
export const adminProducerSchema = producerPrivateSchema.extend({
  representative: z.string(),
});
export const adminOverviewSchema = z.object({
  producers: z.record(approvalStatusSchema, z.number().int().nonnegative()),
  activeProducers: z.number().int().nonnegative(),
  hiddenProducts: z.number().int().nonnegative(),
  newUsers: z.number().int().nonnegative(),
});
export const productSummarySchema = z.object({
  id: uuidSchema,
  producerId: uuidSchema,
  name: z.string(),
  description: z.string(),
  price: priceSchema,
  currency: z.literal('DOP'),
  stock: stockSchema,
  unit: unitSchema,
  category: categorySchema,
  coverImage: mediaSchema,
  availability: z.enum(['available', 'sold_out']),
  presentation: presentationSchema.optional(),
  piecesPerPresentation: z.string().optional(),
  minimumQuantity: z.string().optional(),
  wholesaleTiers: wholesaleTiersSchema.optional(),
});
export const productPublicSchema = productSummarySchema.extend({
  images: z.array(mediaSchema).min(1).max(5),
  producer: z.object({ id: uuidSchema, businessName: z.string(), location: z.string().optional() }),
});
export const favoriteListSchema = z.object({ data: z.array(productPublicSchema) });
export const productPrivateSchema = productPublicSchema.extend({
  version: versionSchema,
  hiddenAt: z.iso.datetime().nullable(),
  hiddenReason: z.string().nullable(),
  deletedAt: z.iso.datetime().nullable(),
  derivedVisibility: z.enum(['public', 'producer_unavailable', 'hidden', 'deleted']),
});
export const cartSchema = z.object({
  data: z.array(
    z.object({
      producerId: uuidSchema,
      businessName: z.string().nullable(),
      items: z.array(
        z.object({
          productId: uuidSchema,
          quantity: stockSchema,
          product: productSummarySchema.nullable(),
        }),
      ),
    }),
  ),
});
export const currentUserSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  producerStatus: approvalStatusSchema.optional(),
});
export const adminUserSchema = currentUserSchema.extend({
  active: z.boolean(),
  createdAt: z.iso.datetime(),
});
export const errorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'INVALID_RESET_TOKEN',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'PRODUCER_NOT_ALLOWED',
  'NOT_FOUND',
  'EMAIL_UNAVAILABLE',
  'VERSION_CONFLICT',
  'CHECKOUT_EMPTY',
  'CHECKOUT_CHANGED',
  'CHECKOUT_RESERVATION_EXPIRED',
  'CHECKOUT_STOCK',
  'CHECKOUT_UNAVAILABLE',
  'CHECKOUT_DELIVERY',
  'IDEMPOTENCY_CONFLICT',
  'ORDER_STOCK_CONFLICT',
  'INVALID_TRANSITION',
  'RESOURCE_DELETED',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_MEDIA',
  'RATE_LIMITED',
  'DEPENDENCY_UNAVAILABLE',
  'INTERNAL_ERROR',
]);
export const errorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
    available: stockSchema.optional(),
    requestId: uuidSchema,
  }),
});
export type ErrorCode = z.output<typeof errorCodeSchema>;
export type ProducerSummary = z.output<typeof producerSummarySchema>;
export type ProducerPublic = z.output<typeof producerPublicSchema>;
export type ProductSummary = z.output<typeof productSummarySchema>;
export type ProductPublic = z.output<typeof productPublicSchema>;
export type ProductPrivate = z.output<typeof productPrivateSchema>;
export type CurrentUser = z.output<typeof currentUserSchema>;
export type ProducerPrivate = z.output<typeof producerPrivateSchema>;
export type AdminProducer = z.output<typeof adminProducerSchema>;
export type AdminUser = z.output<typeof adminUserSchema>;
export type ErrorResponse = z.output<typeof errorResponseSchema>;
export type DataResponse<T> = { data: T };
export const authResponseSchema = z.object({
  data: currentUserSchema,
  meta: z.object({
    csrfToken: z.string().regex(/^[0-9a-f]{64}$/),
    session: z.object({ idleExpiresAt: z.iso.datetime(), absoluteExpiresAt: z.iso.datetime() }),
  }),
});
export type AuthResponse = z.output<typeof authResponseSchema>;
export type PageResponse<T> = DataResponse<T[]> & { meta: ReturnType<typeof paginationMeta> };
export type RegistrationResponse = DataResponse<{
  id: string;
  role: 'client' | 'producer';
  message: string;
}>;
export function paginationMeta(page: number, pageSize: number, total: number) {
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100 ||
    !Number.isSafeInteger(total) ||
    total < 0
  )
    throw new RangeError('Paginación inválida');
  return { page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}
type ProducerRecord = ProducerVisibility & {
  id: string;
  businessName: string;
  location: string;
  description: string;
  publicContact: string | null;
  photo: { id: string } | null;
  version: number;
  createdAt?: Date | number;
};
const media = (id: string) => ({ id, url: `/api/v1/media/${encodeURIComponent(id)}` });
const iso = (value: Date | string | null) =>
  value === null ? null : new Date(value).toISOString();
function producerFields(row: ProducerRecord) {
  return {
    id: row.id,
    businessName: row.businessName,
    location: row.location,
    photo: row.photo ? media(row.photo.id) : null,
    description: row.description,
    publicContact: row.publicContact,
  };
}
export function toProducerSummary(row: ProducerRecord) {
  if (!isProducerPublic(row)) throw new Error('Productor no público');
  return producerSummarySchema.parse(producerFields(row));
}
export function toProducerPublic(row: ProducerRecord) {
  if (!isProducerPublic(row)) throw new Error('Productor no público');
  return producerPublicSchema.parse({
    ...producerFields(row),
    memberSince: row.createdAt === undefined ? undefined : new Date(row.createdAt).toISOString(),
  });
}
export function toProducerPrivate(row: ProducerRecord) {
  return producerPrivateSchema.parse({
    ...producerFields(row),
    version: row.version,
    approvalStatus: row.approvalStatus,
  });
}
export function toAdminProducer(row: ProducerRecord, representative: string) {
  return adminProducerSchema.parse({ ...toProducerPrivate(row), representative });
}
type ProductRecord = ProductVisibility & {
  id: string;
  producerId: string;
  name: string;
  description: string;
  price: { toString(): string };
  stock: { toString(): string };
  currency: string;
  unit: { code: string; label: string; quantityScale: number };
  category: { code: string; label: string };
  images: Array<{ position: number; media: { id: string; state: string } }>;
  producer: ProducerVisibility & { id: string; businessName: string; location?: string };
  version: number;
  hiddenReason: string | null;
  presentation?: z.output<typeof presentationSchema>;
  piecesPerPresentation?: string;
  minimumQuantity?: string;
  wholesaleTiers?: WholesaleTier[];
};
function productFields(row: ProductRecord) {
  if (row.producerId !== row.producer.id) throw new Error('Productor inconsistente');
  const sorted = [...row.images].sort((a, b) => a.position - b.position);
  if (sorted.some((image) => image.media.state !== 'ready')) throw new Error('Imagen no preparada');
  const images = sorted.map((image) => media(image.media.id));
  const stock = stockSchema.parse(row.stock.toString());
  return {
    id: row.id,
    producerId: row.producerId,
    name: row.name,
    description: row.description,
    price: row.price.toString(),
    currency: row.currency,
    stock,
    unit: row.unit,
    category: row.category,
    coverImage: images[0],
    images,
    producer: {
      id: row.producer.id,
      businessName: row.producer.businessName,
      ...(row.producer.location ? { location: row.producer.location } : {}),
    },
    availability: stock === '0' ? 'sold_out' : 'available',
    ...(row.presentation
      ? {
          presentation: row.presentation,
          piecesPerPresentation: row.piecesPerPresentation,
          minimumQuantity: row.minimumQuantity,
          wholesaleTiers: row.wholesaleTiers,
        }
      : {}),
  };
}
export function toProductPublic(row: ProductRecord) {
  if (deriveProductVisibility(row) !== 'public') throw new Error('Producto no público');
  return productPublicSchema.parse(productFields(row));
}
export function toProductSummary(row: ProductRecord) {
  if (deriveProductVisibility(row) !== 'public') throw new Error('Producto no público');
  return productSummarySchema.parse(productFields(row));
}
export function toProductPrivate(row: ProductRecord) {
  return productPrivateSchema.parse({
    ...productFields(row),
    version: row.version,
    hiddenAt: iso(row.hiddenAt),
    hiddenReason: row.hiddenReason,
    deletedAt: iso(row.deletedAt),
    derivedVisibility: deriveProductVisibility(row),
  });
}
type UserRecord = {
  id: string;
  name: string;
  emailCanonical: string;
  role: z.output<typeof roleSchema>;
  producerProfile?: { approvalStatus: z.output<typeof approvalStatusSchema> } | null;
};
export function toCurrentUser(row: UserRecord) {
  return currentUserSchema.parse({
    id: row.id,
    name: row.name,
    email: row.emailCanonical,
    role: row.role,
    producerStatus: row.producerProfile?.approvalStatus,
  });
}
export function toAdminUser(row: UserRecord & { active: boolean; createdAt: Date | string }) {
  return adminUserSchema.parse({
    ...toCurrentUser(row),
    active: row.active,
    createdAt: iso(row.createdAt),
  });
}
