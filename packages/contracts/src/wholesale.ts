import { priceSchema, stockSchema, uuidSchema, z } from './inputs';

export const wholesaleRequestSchema = z.strictObject({
  productId: uuidSchema,
  quantity: z
    .string()
    .regex(/^(0|[1-9][0-9]{0,10})(\.[0-9]{1,3})?$/)
    .refine((value) => /[1-9]/.test(value), 'Indica una cantidad positiva'),
  note: z.string().trim().max(500).default(''),
});
export const wholesaleOfferSchema = z.strictObject({
  total: priceSchema,
  deliveryDate: z.iso.date(),
  note: z.string().trim().max(500).default(''),
});

export const wholesaleQuoteSchema = z.object({
  id: uuidSchema,
  productId: uuidSchema,
  productName: z.string(),
  businessName: z.string(),
  customerName: z.string(),
  quantity: stockSchema,
  unit: z.string(),
  note: z.string(),
  createdAt: z.iso.datetime(),
  offer: wholesaleOfferSchema.nullable(),
});
export const wholesaleQuotesSchema = z.object({
  data: z.array(wholesaleQuoteSchema),
  meta: z.object({ page: z.number(), totalPages: z.number() }),
});
export type WholesaleQuoteRequest = z.output<typeof wholesaleRequestSchema>;
export type WholesaleQuoteOffer = z.output<typeof wholesaleOfferSchema>;
