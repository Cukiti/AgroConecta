import type { ApprovalStatus } from './inputs';

export interface ProducerVisibility {
  user: { active: boolean };
  approvalStatus: ApprovalStatus;
}
export interface ProductVisibility {
  producer: ProducerVisibility;
  hiddenAt: Date | string | null;
  deletedAt: Date | string | null;
}
export function isProducerPublic(producer: ProducerVisibility): boolean {
  return producer.user.active && producer.approvalStatus === 'approved';
}
export function deriveProductVisibility(product: ProductVisibility) {
  if (product.deletedAt !== null) return 'deleted' as const;
  if (product.hiddenAt !== null) return 'hidden' as const;
  if (!isProducerPublic(product.producer)) return 'producer_unavailable' as const;
  return 'public' as const;
}
export const publicProducerWhere = { user: { active: true }, approvalStatus: 'approved' } as const;
export const publicProductWhere = {
  producer: publicProducerWhere,
  hiddenAt: null,
  deletedAt: null,
} as const;
export function isProducerTransitionAllowed(from: ApprovalStatus, to: ApprovalStatus): boolean {
  return (
    (from === 'pending' && (to === 'approved' || to === 'rejected')) ||
    (from === 'approved' && to === 'suspended') ||
    (from === 'suspended' && to === 'approved')
  );
}
