import { presentationSchema, priceSchema, stockSchema, uuidSchema, z } from './inputs';

const summaryVersionSchema = z.string().regex(/^[0-9a-f]{64}$/);
const amountSchema = z.string().regex(/^(0|[1-9][0-9]{0,23})\.[0-9]{2}$/);

export const checkoutInputSchema = z.strictObject({
  producerId: uuidSchema,
  idempotencyKey: uuidSchema,
  summaryVersion: summaryVersionSchema,
  paymentAction: z.enum(['approve', 'decline']),
});

const checkoutLineSchema = z.object({
  productId: uuidSchema,
  name: z.string(),
  unit: z.object({
    code: z.string(),
    label: z.string(),
    quantityScale: z.union([z.literal(0), z.literal(3)]),
  }),
  quantity: stockSchema,
  unitPrice: priceSchema,
  subtotal: amountSchema,
  presentation: presentationSchema.optional(),
});

const checkoutSummarySchema = z.object({
  producerId: uuidSchema,
  businessName: z.string(),
  currency: z.literal('DOP'),
  fulfillment: z.literal('pickup'),
  pickupCost: z.literal('0.00'),
  lines: z.array(checkoutLineSchema).min(1).max(50),
  subtotal: amountSchema,
  total: amountSchema,
});

export const checkoutQuoteSchema = z.object({
  data: checkoutSummarySchema.extend({ summaryVersion: summaryVersionSchema }),
});

export const checkoutResultSchema = z.object({
  data: z.discriminatedUnion('outcome', [
    z.object({ outcome: z.literal('approved'), orderId: uuidSchema, total: amountSchema }),
    z.object({ outcome: z.literal('declined') }),
  ]),
});

export type CheckoutInput = z.output<typeof checkoutInputSchema>;
export type CheckoutSummary = z.output<typeof checkoutSummarySchema>;
export type CheckoutResult = z.output<typeof checkoutResultSchema>['data'];

export const orderStatusSchema = z.enum([
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'DELIVERED',
  'CANCELLED',
]);
export type OrderStatus = z.output<typeof orderStatusSchema>;

export const nextOrderStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY_FOR_PICKUP',
  READY_FOR_PICKUP: 'DELIVERED',
};

export const orderStatusUpdateSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('READY_FOR_PICKUP'),
    pickupNote: z.string().trim().min(1).max(500),
  }),
  z.strictObject({ status: z.enum(['CONFIRMED', 'PREPARING', 'DELIVERED', 'CANCELLED']) }),
]);
export type OrderStatusUpdate = z.output<typeof orderStatusUpdateSchema>;
export const orderRatingInputSchema = z.strictObject({
  score: z.number().int().min(1).max(5),
});
export type OrderRatingInput = z.output<typeof orderRatingInputSchema>;

const orderFields = {
  id: uuidSchema,
  status: orderStatusSchema,
  createdAt: z.iso.datetime(),
  rating: z.number().int().min(1).max(5).nullable(),
  customerName: z.string(),
};
export const orderDetailSchema = z.object({
  data: checkoutSummarySchema.extend({
    ...orderFields,
    payment: z.object({ mode: z.literal('simulated'), status: z.enum(['approved', 'voided']) }),
    pickupNote: z.string().nullable(),
    history: z.array(z.object({ status: orderStatusSchema, at: z.iso.datetime() })),
  }),
});
export const orderMessageSchema = z.object({
  id: uuidSchema,
  orderId: uuidSchema,
  authorName: z.string(),
  role: z.enum(['client', 'producer']),
  text: z.string(),
  createdAt: z.iso.datetime(),
});
export const orderMessageListSchema = z.object({ data: z.array(orderMessageSchema) });
export const inboxThreadSchema = z.object({
  orderId: uuidSchema,
  title: z.string(),
  status: orderStatusSchema,
  closed: z.boolean(),
  preview: z.string().nullable(),
  from: z.enum(['client', 'producer']).nullable(),
  at: z.iso.datetime(),
  unseen: z.boolean(),
});
export const inboxSchema = z.object({ data: z.array(inboxThreadSchema) });
export const orderListSchema = z.object({
  data: z.array(
    checkoutSummarySchema.pick({ businessName: true, currency: true, total: true }).extend({
      ...orderFields,
      lines: z.array(
        checkoutLineSchema.pick({
          productId: true,
          name: true,
          quantity: true,
          unit: true,
          subtotal: true,
          presentation: true,
        }),
      ),
    }),
  ),
  meta: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});
