import { directItemSchema, uuidSchema, z } from '@agroconecta/contracts';

export const purchaseIntentSchema = directItemSchema.extend({
  producerId: uuidSchema,
  action: z.enum(['buy', 'cart', 'quick-cart']),
});
export type PurchaseIntent = z.output<typeof purchaseIntentSchema>;

export function purchaseLogin(intent: PurchaseIntent, path = '/iniciar-sesion') {
  return path + '?' + new URLSearchParams(intent).toString();
}

export function directCheckout({
  producerId,
  productId,
  quantity,
}: Omit<PurchaseIntent, 'action'>) {
  return '/checkout/' + producerId + '?' + new URLSearchParams({ productId, quantity });
}
