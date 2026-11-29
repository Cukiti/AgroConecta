import { uuidSchema, z } from './inputs';

export const notificationKindSchema = z.enum([
  'producer_pending',
  'producer_approved',
  'producer_rejected',
  'order_created',
  'payment_approved',
  'order_status',
  'order_received',
  'message',
  'review',
  'quote_requested',
  'quote_answered',
]);

export type NotificationKind = z.output<typeof notificationKindSchema>;

export const notificationsSchema = z.object({
  data: z.array(
    z.object({
      id: uuidSchema,
      kind: notificationKindSchema,
      title: z.string(),
      detail: z.string().nullable(),
      href: z.string().regex(/^\/(?![\\/])/),
      createdAt: z.iso.datetime(),
      readAt: z.iso.datetime().nullable(),
    }),
  ),
  meta: z.object({
    page: z.number(),
    totalPages: z.number(),
    unread: z.number(),
    unreadEvents: z.number().optional(),
  }),
});
