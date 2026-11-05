import { z } from 'zod';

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

const producerRegistration = z.strictObject({ businessName: text(160), location: text(200) });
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
export const resetConfirmInputSchema = z.strictObject({
  token: z.string().regex(/^[0-9a-f]{64}$/),
  password: passwordSchema,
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
export const productCreateInputSchema = z.strictObject({
  name: text(160),
  description: text(5000),
  price: priceSchema,
  currency: z.literal('DOP'),
  stock: stockInputSchema,
  categoryCode: code,
  unitCode: code,
  imageAssetIds: images,
});
export const productUpdateInputSchema = z
  .strictObject({
    version: versionSchema,
    name: text(160).optional(),
    description: text(5000).optional(),
    price: priceSchema.optional(),
    stock: stockInputSchema.optional(),
    categoryCode: code.optional(),
    imageAssetIds: images.optional(),
  })
  .refine(nonemptyPatch, 'Indica al menos un cambio');
export const productDeleteInputSchema = z.strictObject({ version: versionSchema });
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
export const productSearchQuerySchema = paginationQuerySchema.extend({
  q: text(120).optional(),
  categoryId: code.optional(),
  availability: z.enum(['available', 'sold_out']).optional(),
});
export const cartItemInputSchema = z.strictObject({ quantity: stockInputSchema });
export type ProductSearchQuery = z.output<typeof productSearchQuerySchema>;
export const adminProducerQuerySchema = z.strictObject({
  ...paginationFields,
  status: approvalStatusSchema.optional(),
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
export type ProfileUpdateInput = z.output<typeof profileUpdateInputSchema>;
export type ProductCreateInput = z.output<typeof productCreateInputSchema>;
export type ProductUpdateInput = z.output<typeof productUpdateInputSchema>;
export type ProducerStatusInput = z.output<typeof producerStatusInputSchema>;
export type ProductVisibilityInput = z.output<typeof productVisibilityInputSchema>;
export type ApprovalStatus = z.output<typeof approvalStatusSchema>;
export type UserRole = z.output<typeof roleSchema>;
export type PaginationQuery = z.output<typeof paginationQuerySchema>;
export type ProductDeleteInput = z.output<typeof productDeleteInputSchema>;
export type MediaUploadFields = z.output<typeof mediaUploadFieldsSchema>;
export type MediaQuery = z.output<typeof mediaQuerySchema>;
export type AdminProducerQuery = z.output<typeof adminProducerQuerySchema>;
export type AdminProductQuery = z.output<typeof adminProductQuerySchema>;
