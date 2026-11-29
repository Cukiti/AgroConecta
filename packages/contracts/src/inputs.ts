import { z } from 'zod';
import { dominicanProvinces } from './provinces';

export { z };
export const uuidSchema = z.uuid();
export const roleSchema = z.enum(['client', 'producer', 'admin']);
export const approvalStatusSchema = z.enum(['pending', 'approved', 'rejected', 'suspended']);
export const versionSchema = z.number().int().min(1).max(2147483647);
const text = (max: number) => z.string().trim().min(1).max(max);
const code = text(40).regex(/^[a-z][a-z0-9-]*$/);
export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const passwordSchema = z.string().min(15).max(128);

/** Validate the original string before PostgreSQL/Decimal can round it. No Number coercion. */
function decimal(scale: number, integerDigits: number, positive: boolean) {
  return z
    .string()
    .regex(new RegExp(`^(0|[1-9][0-9]{0,${integerDigits - 1}})(\\.[0-9]{1,${scale}})?$`))
    .refine((value) => !positive || /[1-9]/.test(value), 'Debe ser mayor que cero');
}
export const priceSchema = decimal(2, 10, true).transform((value) => {
  const [whole, fraction = ''] = value.split('.');
  return `${whole}.${fraction.padEnd(2, '0')}`;
});
export const stockSchema = decimal(3, 11, false).transform((value) =>
  value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value,
);
// Preserve submitted precision until the unit is checked by the product service.
const stockInputSchema = decimal(3, 11, false);
export function validateQuantityForScale(value: unknown, scale: 0 | 3): string {
  // Check the raw scale, including fractional zeroes, rather than normalizing first.
  const parsed = decimal(scale === 0 ? 3 : scale, 11, false).parse(value);
  if (scale === 0 && parsed.includes('.')) {
    throw new z.ZodError([
      { code: 'custom', path: ['stock'], message: 'Esta unidad requiere enteros' },
    ]);
  }
  return stockSchema.parse(parsed);
}

export const registrationPhoneSchema = z.string().regex(/^8(?:09|29|49)-\d{3}-\d{4}$/);
export const callsOnlyContactSuffix = ' · Solo llamadas';
const producerRegistration = z.strictObject({
  businessName: text(160), location: text(200), publicPhone: registrationPhoneSchema.optional(),
});
const registrationFields = { name: text(120), email: emailSchema, password: passwordSchema };
export const registerInputSchema = z.discriminatedUnion('role', [
  z.strictObject({ ...registrationFields, role: z.literal('client') }),
  z.strictObject({
    ...registrationFields,
    role: z.literal('producer'),
    producer: producerRegistration,
  }),
]);
// Login must allow verification of existing passwords, not apply creation policy again.
export const loginInputSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export const resetRequestInputSchema = z.strictObject({ email: emailSchema });
export const resetTokenInputSchema = z.strictObject({ token: z.string().regex(/^[0-9a-f]{64}$/) });
export const resetConfirmInputSchema = resetTokenInputSchema.extend({ password: passwordSchema });
export const accountNameInputSchema = z.strictObject({
  name: text(120).refine((value) => !/[<>]/.test(value), 'Sin HTML'),
});
const profileFields = {
  businessName: text(160).optional(),
  description: z.string().trim().max(3000).optional(),
  location: text(200).optional(),
  publicContact: text(200).nullable().optional(),
  photoAssetId: uuidSchema.nullable().optional(),
};
const nonemptyPatch = (value: Record<string, unknown>) =>
  Object.entries(value).some(([key, entry]) => key !== 'version' && entry !== undefined);
export const profileUpdateInputSchema = z
  .strictObject({ version: versionSchema, ...profileFields })
  .refine(nonemptyPatch, 'Indica al menos un cambio');
const images = z
  .array(uuidSchema)
  .min(1)
  .max(5)
  .refine((ids) => new Set(ids).size === ids.length, 'Imágenes duplicadas');
export const presentationSchema = z.enum(['unidad', 'docena', 'caja', 'saco']);
const positiveWhole = z.string().regex(/^[1-9][0-9]{0,10}$/);
export const wholesaleTiersSchema = z.array(z.strictObject({
  minimum: positiveWhole,
  price: priceSchema,
})).max(10).refine(
  (tiers) => tiers.every((tier, index) => !index || Number(tier.minimum) > Number(tiers[index - 1].minimum)),
  'Ordena los mínimos de menor a mayor, sin repetirlos',
);
export type WholesaleTier = z.output<typeof wholesaleTiersSchema>[number];

export function wholesaleTiersFit(tiers: WholesaleTier[], price: string, minimum: string) {
  return tiers.every((tier, index) =>
    Number(tier.minimum) >= Number(minimum) &&
    Number(tier.price) < Number(index ? tiers[index - 1].price : price),
  );
}
export const productCreateInputSchema = z
  .strictObject({
    name: text(160),
    description: text(5000),
    price: priceSchema,
    currency: z.literal('DOP'),
    stock: stockInputSchema,
    categoryCode: code,
    unitCode: code.optional(),
    imageAssetIds: images,
    presentation: presentationSchema.optional(),
    piecesPerPresentation: positiveWhole.optional(),
    minimumQuantity: positiveWhole.optional(),
    wholesaleTiers: wholesaleTiersSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.presentation) {
      if (!value.unitCode)
        ctx.addIssue({ code: 'custom', path: ['unitCode'], message: 'Elige una unidad' });
      if (value.wholesaleTiers?.length)
        ctx.addIssue({ code: 'custom', path: ['wholesaleTiers'], message: 'Elige una presentación' });
      return;
    }
    const fixed =
      value.presentation === 'unidad' ? '1' : value.presentation === 'docena' ? '12' : undefined;
    if (fixed) {
      if (value.piecesPerPresentation && value.piecesPerPresentation !== fixed)
        ctx.addIssue({
          code: 'custom',
          path: ['piecesPerPresentation'],
          message: 'Esta presentación tiene las piezas fijas',
        });
    } else if (!value.piecesPerPresentation)
      ctx.addIssue({
        code: 'custom',
        path: ['piecesPerPresentation'],
        message: 'Indica las piezas',
      });
    if (!value.minimumQuantity)
      ctx.addIssue({ code: 'custom', path: ['minimumQuantity'], message: 'Indica el mínimo' });
    if (value.minimumQuantity && !wholesaleTiersFit(value.wholesaleTiers ?? [], value.price, value.minimumQuantity))
      ctx.addIssue({ code: 'custom', path: ['wholesaleTiers'], message: 'Usa mínimos válidos y precios descendentes' });
    if (value.stock.includes('.'))
      ctx.addIssue({
        code: 'custom',
        path: ['stock'],
        message: 'El stock de una presentación es entero',
      });
  });
export const productUpdateInputSchema = z
  .strictObject({
    version: versionSchema,
    name: text(160).optional(),
    description: text(5000).optional(),
    price: priceSchema.optional(),
    stock: stockInputSchema.optional(),
    minimumQuantity: positiveWhole.optional(),
    wholesaleTiers: wholesaleTiersSchema.optional(),
    categoryCode: code.optional(),
    imageAssetIds: images.optional(),
  })
  .refine(nonemptyPatch, 'Indica al menos un cambio');
export const productDeleteInputSchema = z.strictObject({ version: versionSchema });
export const producerListingInputSchema = z.strictObject({
  version: versionSchema,
  hidden: z.boolean(),
});
export const orderMessageInputSchema = z.strictObject({
  text: z.string().trim().max(1000).refine((value) => !/[<>]/.test(value), 'Sin HTML').default(''),
  imageId: uuidSchema.optional(),
}).refine(({ text, imageId }) => Boolean(text || imageId), 'Añade un mensaje o una imagen');
export const producerStatusInputSchema = z
  .strictObject({
    version: versionSchema,
    status: approvalStatusSchema.exclude(['pending']),
    reason: text(1000).optional(),
  })
  .refine((value) => value.status === 'approved' || value.reason !== undefined, 'Indica el motivo');
export const productVisibilityInputSchema = z
  .strictObject({
    version: versionSchema,
    hidden: z.boolean(),
    reason: text(1000).optional(),
  })
  .refine((value) => !value.hidden || value.reason !== undefined, 'Indica el motivo');
export const mediaUploadFieldsSchema = z.strictObject({ purpose: z.enum(['product', 'profile']) });
export const mediaQuerySchema = z.strictObject({
  variant: z.enum(['thumbnail', 'full']).default('full'),
});
const queryInteger = (max: number, fallback: number) =>
  z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(max))
    .default(fallback);
const paginationFields = { page: queryInteger(2147483647, 1), pageSize: queryInteger(100, 20) };
export const paginationQuerySchema = z.strictObject(paginationFields);
export const producerSearchQuerySchema = paginationQuerySchema.extend({
  q: text(160).optional(),
  province: z.enum(dominicanProvinces).optional(),
});
export type ProducerSearchQuery = z.output<typeof producerSearchQuerySchema>;
export const salesPeriodSchema = z.strictObject({ period: z.enum(['week', 'month', 'year']).default('month') });
export type SalesPeriod = z.output<typeof salesPeriodSchema>['period'];
export const orderListQuerySchema = paginationQuerySchema.extend({
  view: z.enum(['open', 'done']).optional(),
  status: z.enum(['PENDING','CONFIRMED','PREPARING','READY_FOR_PICKUP','SHIPPED','DELIVERED','CANCELLED']).optional(),
  date: z.iso.date().optional(),
});
export const productSearchQuerySchema = paginationQuerySchema
  .extend({
    q: text(120).optional(),
    categoryId: code.optional(),
    availability: z.enum(['available', 'sold_out', 'below_minimum']).optional(),
    location: text(200).optional(),
    minPrice: decimal(2, 10, false).optional(),
    maxPrice: decimal(2, 10, false).optional(),
    sort: z.enum(['recent', 'price_asc', 'price_desc']).optional(),
  })
  .refine(
    ({ minPrice, maxPrice }) => !minPrice || !maxPrice || Number(minPrice) <= Number(maxPrice),
    { path: ['maxPrice'], message: 'El precio máximo debe ser igual o mayor al mínimo' },
  );
export const cartItemInputSchema = z.strictObject({ quantity: stockInputSchema });
export const cartChangeInputSchema = cartItemInputSchema.extend({ increment: z.literal(true).optional() });
export type CartChangeInput = z.output<typeof cartChangeInputSchema>;
export const directItemSchema = cartItemInputSchema.extend({ productId: uuidSchema });
export type DirectItem = z.output<typeof directItemSchema>;
export type ProductSearchQuery = z.output<typeof productSearchQuerySchema>;
export const adminProducerQuerySchema = z.strictObject({
  ...paginationFields,
  status: approvalStatusSchema.optional(),
});
export const adminUserQuerySchema = paginationQuerySchema.extend({
  q: text(160).optional(),
  role: roleSchema.optional(),
  active: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});
const queryBoolean = z.enum(['true', 'false']).transform((value) => value === 'true');
export const adminProductQuerySchema = z.strictObject({
  ...paginationFields,
  producerId: uuidSchema.optional(),
  hidden: queryBoolean.optional(),
  deleted: queryBoolean.optional(),
});
export type RegisterInput = z.output<typeof registerInputSchema>;
export type LoginInput = z.output<typeof loginInputSchema>;
export type ResetRequestInput = z.output<typeof resetRequestInputSchema>;
export type ResetConfirmInput = z.output<typeof resetConfirmInputSchema>;
export type AccountNameInput = z.output<typeof accountNameInputSchema>;
export type ProfileUpdateInput = z.output<typeof profileUpdateInputSchema>;
export type ProductCreateInput = z.output<typeof productCreateInputSchema>;
export type ProductUpdateInput = z.output<typeof productUpdateInputSchema>;
export type ProducerListingInput = z.output<typeof producerListingInputSchema>;
export type OrderMessageInput = z.output<typeof orderMessageInputSchema>;
export type ProducerStatusInput = z.output<typeof producerStatusInputSchema>;
export type ProductVisibilityInput = z.output<typeof productVisibilityInputSchema>;
export type ApprovalStatus = z.output<typeof approvalStatusSchema>;
export type UserRole = z.output<typeof roleSchema>;
export type PaginationQuery = z.output<typeof paginationQuerySchema>;
export type OrderListQuery = z.output<typeof orderListQuerySchema>;
export type ProductDeleteInput = z.output<typeof productDeleteInputSchema>;
export type MediaUploadFields = z.output<typeof mediaUploadFieldsSchema>;
export type MediaQuery = z.output<typeof mediaQuerySchema>;
export type AdminProducerQuery = z.output<typeof adminProducerQuerySchema>;
export type AdminProductQuery = z.output<typeof adminProductQuerySchema>;
export type AdminUserQuery = z.output<typeof adminUserQuerySchema>;
