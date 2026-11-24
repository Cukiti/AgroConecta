import type {
  ApprovalStatus,
  CheckoutResult,
  CheckoutSummary,
  OrderStatus,
  UserRole,
} from '@agroconecta/contracts';
export interface User {
  id: string;
  name: string;
  emailCanonical: string;
  passwordHash: string;
  role: UserRole;
  active: boolean;
  credentialVersion: number;
  failedLoginCount: number;
  failureWindowStartedAt: number | null;
  lockedUntil: number | null;
  createdAt: number;
  updatedAt: number;
  producerId: string | null;
}
export interface EmailIndex {
  id: string;
  userId: string;
}
export interface Profile {
  id: string;
  userId: string;
  businessName: string;
  description: string;
  location: string;
  publicContact: string | null;
  photoAssetId: string | null;
  approvalStatus: ApprovalStatus;
  version: number;
  createdAt: number;
  updatedAt: number;
}
export interface Session {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: number;
  lastUserActivityAt: number;
  absoluteExpiresAt: number;
  revokedAt: number | null;
  credentialVersion: number;
}
export interface Reset {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: number;
  expiresAt: number;
  usedAt: number | null;
  revokedAt: number | null;
}
export interface Product {
  id: string;
  producerId: string;
  name: string;
  description: string;
  price: string;
  currency: 'DOP';
  stock: string;
  categoryCode: string;
  unitCode: string;
  quantityScale: 0 | 3;
  presentation?: 'unidad' | 'docena' | 'caja' | 'saco';
  piecesPerPresentation?: string;
  minimumQuantity?: string;
  imageAssetIds: string[];
  hiddenAt: number | null;
  hiddenReason: string | null;
  deletedAt: number | null;
  version: number;
  createdAt: number;
  updatedAt: number;
}
export interface Cart {
  id: string;
  items: { productId: string; producerId: string; quantity: string }[];
}
export interface Order extends CheckoutSummary {
  id: string;
  customerId: string;
  status: OrderStatus;
  payment: { mode: 'simulated'; status: 'approved' | 'voided' };
  pickupNote?: string;
  rating?: number;
  history: { status: OrderStatus; actorId: string; at: number }[];
  createdAt: number;
  updatedAt: number;
}
export interface OrderMessage {
  id: string;
  orderId: string;
  authorName: string;
  role: 'client' | 'producer';
  text: string;
  createdAt: number;
}
export interface InboxCursor {
  id: string;
  seen: Record<string, number>;
}
export interface FavoriteList {
  id: string;
  productIds: string[];
}
export interface CheckoutAttempt {
  id: string;
  fingerprint: string;
  result: CheckoutResult;
  createdAt: number;
}
export interface Media {
  id: string;
  ownerUserId: string;
  purpose: 'profile' | 'product';
  state: 'ready' | 'failed';
  storageKey: string;
  mime: string;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: number;
  expiresAt: number | null;
  association: { kind: 'profile' | 'product'; id: string } | null;
}
export interface Category {
  id: string;
  code: string;
  label: string;
  active: boolean;
}
export interface Unit extends Category {
  kind: 'weight' | 'count';
  quantityScale: 0 | 3;
}
export interface Moderation {
  id: string;
  adminUserId: string;
  producerId: string | null;
  productId: string | null;
  action: 'approve' | 'reject' | 'suspend' | 'hide';
  beforeState: string;
  afterState: string;
  reason: string | null;
  createdAt: number;
}
export interface Context {
  user: User;
  session: Session;
  profile: Profile | null;
  csrfToken: string;
}
