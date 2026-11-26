import type {
  ApprovalStatus,
  CheckoutResult,
  CheckoutSummary,
  DeliveryOption,
  NotificationKind,
  OrderStatus,
  ProductReviewInput,
  UserRole,
  WholesaleTier,
  WholesaleQuoteOffer,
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
  holds?: { customerId: string; quantity: string; expiresAt: number }[];
  categoryCode: string;
  unitCode: string;
  quantityScale: 0 | 3;
  presentation?: 'unidad' | 'docena' | 'caja' | 'saco';
  piecesPerPresentation?: string;
  minimumQuantity?: string;
  wholesaleTiers?: WholesaleTier[];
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
  receivedAt?: number;
  deliveryAddress?: string;
  history: { status: OrderStatus; actorId: string; at: number }[];
  createdAt: number;
  updatedAt: number;
}
export interface StoredReview extends ProductReviewInput {
  id: string;
  orderId: string;
  productId: string;
  createdAt: number;
  reply: string | null;
}

export interface OrderMessage {
  id: string;
  orderId: string;
  authorName: string;
  role: 'client' | 'producer';
  text: string;
  imageId?: string;
  createdAt: number;
}
export interface DeliverySettings {
  id: string;
  options: DeliveryOption[];
}
export interface WholesaleQuote {
  id: string;
  customerId: string;
  producerId: string;
  productId: string;
  productName: string;
  businessName: string;
  customerName: string;
  quantity: string;
  unit: string;
  note: string;
  createdAt: number;
  offer: WholesaleQuoteOffer | null;
}
export interface Notification {
  id: string;
  recipientId: string;
  kind: NotificationKind;
  title: string;
  detail: string | null;
  href: string;
  createdAt: number;
  readAt: number | null;
  messageSenderId?: string;
  emailPending?: boolean;
  emailAttempt?: number;
  emailNextAt?: number;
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
export interface CheckoutReservation {
  id: string;
  token: string;
  selection: string;
  expiresAt: number;
  productIds: string[];
}
export interface Media {
  id: string;
  ownerUserId: string;
  purpose: 'profile' | 'product' | 'order_message';
  orderId?: string;
  state: 'ready' | 'failed';
  storageKey: string;
  mime: string;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: number;
  expiresAt: number | null;
  association: { kind: 'profile' | 'product' | 'order_message'; id: string } | null;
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
  action: 'approve' | 'reject' | 'suspend' | 'hide' | 'unhide';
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
