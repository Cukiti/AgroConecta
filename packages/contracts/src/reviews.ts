import { uuidSchema, z } from './inputs';

export const reviewPhrases = [
  'Excelente producto',
  'Llegó fresco',
  'Buena calidad',
  'Puede mejorar',
] as const;
export const productReviewInputSchema = z.strictObject({
  score: z.number().int().min(1).max(5),
  phrase: z.enum(reviewPhrases).optional(),
  comment: z.string().trim().max(600).default(''),
});
export type ProductReviewInput = z.output<typeof productReviewInputSchema>;
export const reviewReplySchema = z.strictObject({ reply: z.string().trim().min(1).max(600) });
export const productReviewSchema = productReviewInputSchema.extend({
  productId: uuidSchema,
  createdAt: z.iso.datetime(),
  reply: z.string().nullable(),
});
export type ProductReview = z.output<typeof productReviewSchema>;
export const productReviewsSchema = z.object({
  data: z.array(productReviewSchema),
  average: z.number().nullable(),
  distribution: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative(),
    z.number().int().nonnegative(), z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
  meta: z.object({ total: z.number(), totalPages: z.number() }),
});
