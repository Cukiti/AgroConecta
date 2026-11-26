import { directItemSchema, uuidSchema, z } from './inputs';

export const deliveryModeSchema = z.enum(['pickup', 'own_delivery', 'courier']);
export const deliveryLabels = {
  pickup: 'Retiro en finca',
  own_delivery: 'Entrega del productor',
  courier: 'Mensajería',
} as const;

export const deliveryPriceSchema = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/)
  .transform((value) => {
    const [whole, fraction = ''] = value.split('.');
    return `${whole}.${fraction.padEnd(2, '0')}`;
  });

const deliveryPlace = z.string().trim().min(1).max(300);
const deliveryFields = { id: uuidSchema, place: deliveryPlace };
const producerDeliveryOption = z.discriminatedUnion('mode', [
  z.strictObject({ ...deliveryFields, mode: z.literal('pickup') }),
  z.strictObject({
    ...deliveryFields,
    mode: z.enum(['own_delivery', 'courier']),
    rateType: z.enum(['zone', 'pound']),
    rate: deliveryPriceSchema,
  }),
]);
export const deliverySettingsInputSchema = z.strictObject({
  options: z
    .array(producerDeliveryOption)
    .min(1)
    .max(20)
    .refine(
      (options) => new Set(options.map((option) => option.id)).size === options.length,
      'Las modalidades deben tener identificadores distintos',
    ),
});
export const deliverySettingsSchema = z.object({ data: deliverySettingsInputSchema });
export const checkoutDeliveryQuerySchema = directItemSchema.partial().extend({
  deliveryOptionId: uuidSchema.optional(),
}).refine((value) => !!value.productId === !!value.quantity, 'Indica el producto y la cantidad.');
export const deliveryAddressSchema = deliveryPlace;
export const totalAmountSchema = z.string().regex(/^(0|[1-9][0-9]{0,24})\.[0-9]{2}$/);
export const quotedDeliverySchema = z.object({
  id: uuidSchema.nullable(),
  mode: deliveryModeSchema,
  place: z.string(),
  cost: totalAmountSchema,
});
export type DeliveryOption = z.output<typeof producerDeliveryOption>;
export type QuotedDelivery = z.output<typeof quotedDeliverySchema>;
