import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  registerInputSchema,
  loginInputSchema,
  resetRequestInputSchema,
  resetConfirmInputSchema,
  resetTokenInputSchema,
  accountNameInputSchema,
  profileUpdateInputSchema,
  producerStatusInputSchema,
  productCreateInputSchema,
  productUpdateInputSchema,
  productDeleteInputSchema,
  producerListingInputSchema,
  productVisibilityInputSchema,
  mediaUploadFieldsSchema,
  mediaQuerySchema,
  paginationQuerySchema,
  producerSearchQuerySchema,
  orderListQuerySchema,
  productSearchQuerySchema,
  cartChangeInputSchema,
  type CartChangeInput,
  checkoutInputSchema,
  reservationInputSchema,
  type ReservationInput,
  checkoutDeliveryQuerySchema,
  deliverySettingsInputSchema,
  wholesaleRequestSchema,
  wholesaleOfferSchema,
  orderStatusUpdateSchema,
  orderRatingInputSchema,
  productReviewInputSchema,
  reviewReplySchema,
  type ProductReviewInput,
  orderMessageInputSchema,
  messageWindowSchema,
  seenMessageSchema,
  pickupNoteSchema,
  salesPeriodSchema,
  type SalesPeriod,
  adminProducerQuerySchema,
  adminProductQuerySchema,
  adminUserQuerySchema,
  uuidSchema,
  type RegisterInput,
  type LoginInput,
  type ResetRequestInput,
  type ResetConfirmInput,
  type AccountNameInput,
  type ProfileUpdateInput,
  type ProducerStatusInput,
  type ProductCreateInput,
  type ProductUpdateInput,
  type ProductDeleteInput,
  type ProducerListingInput,
  type ProductVisibilityInput,
  type MediaUploadFields,
  type MediaQuery,
  type PaginationQuery,
  type ProducerSearchQuery,
  type OrderListQuery,
  type ProductSearchQuery,
  type CheckoutInput,
  type DeliveryOption,
  type WholesaleQuoteRequest,
  type WholesaleQuoteOffer,
  type OrderStatusUpdate,
  type OrderRatingInput,
  type OrderMessageInput,
  type AdminProducerQuery,
  type AdminUserQuery,
  type AdminProductQuery,
} from '@agroconecta/contracts';
import { ContractValidationPipe as V } from '../contracts/contract-validation.pipe';
import { OriginGuard, PublicRateGuard, sessionToken } from '../auth/auth.guards';
import { AUTH_POLICY } from '../auth/auth.settings';
import { AuthError } from '../auth/auth.error';
import { FireAuth } from './auth.service';
import { FireDomain } from './domain.service';
import { FireNotifications } from './notifications.service';
import { FireReset } from './reset.service';
import { FireMedia } from './media.service';
import { FireSessionGuard, FireCsrfGuard, type FireRequest } from './guards';
import type { Context } from './models';
import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { UploadOriginGuard } from '../producers/profile-media.service';
@Injectable()
export class FireUploadGuard implements CanActivate {
  constructor(
    private readonly auth: FireAuth,
    private readonly upload: UploadOriginGuard,
    private readonly domain: FireDomain,
  ) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<FireRequest>();
    if (req.params.id !== undefined) {
      const id = uuidSchema.safeParse(req.params.id);
      if (!id.success) throw new AuthError('NOT_FOUND', 404);
      await this.domain.authorizeOrderMessageUpload(req.fire!, id.data);
    } else {
      await this.auth.store.run((tx) => this.auth.actor(tx, req.fire!, 'producer', true));
    }
    req.uploadUserId = req.fire!.user.id;
    return this.upload.canActivate(context);
  }
}

@Controller()
export class FireHealth {
  constructor(private readonly auth: FireAuth) {}
  @Get('health') async health() {
    try {
      await this.auth.store.ping();
      return { status: 'ok', database: 'ok', provider: this.auth.store.provider, markers: 0 };
    } catch {
      throw new ServiceUnavailableException('Base de datos no disponible');
    }
  }
}
@Controller('api/v1')
export class FireController {
  constructor(
    private readonly auth: FireAuth,
    private readonly domain: FireDomain,
    private readonly notifications: FireNotifications,
    private readonly resets: FireReset,
    private readonly media: FireMedia,
  ) {}
  @Post('auth/register') @UseGuards(OriginGuard, PublicRateGuard) async register(
    @Body(new V(registerInputSchema)) input: RegisterInput,
  ) {
    return { data: await this.auth.register(input) };
  }
  @Post('auth/login') @HttpCode(200) @UseGuards(OriginGuard, PublicRateGuard) async login(
    @Body(new V(loginInputSchema)) input: LoginInput,
    @Req() req: FireRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(input, sessionToken(req));
    res.cookie(AUTH_POLICY.cookieName, result.rawToken, {
      httpOnly: true,
      secure: this.auth.settings.secureCookies,
      sameSite: 'lax',
      path: '/api/v1',
      expires: result.expiresAt,
      maxAge: AUTH_POLICY.absoluteMs,
    });
    return result.response;
  }
  @Get('auth/me') @UseGuards(FireSessionGuard) me(@Req() req: FireRequest) {
    const c = req.fire!;
    return this.auth.response(c.user, c.session, c.profile);
  }
  @Get('auth/session') async session(@Req() req: FireRequest) {
    try {
      const { user, session, profile } = await this.auth.authenticate(sessionToken(req));
      return { session: this.auth.response(user, session, profile) };
    } catch (error) {
      if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
      return { session: null };
    }
  }
  @Patch('auth/account')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  rename(@Req() req: FireRequest, @Body(new V(accountNameInputSchema)) input: AccountNameInput) {
    return this.auth.rename(req.fire!, input.name);
  }
  @Post('auth/session/activity')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  activity(@Req() req: FireRequest) {
    return this.auth.activity(req.fire!);
  }
  @Post('auth/logout') @HttpCode(204) @UseGuards(OriginGuard) async logout(
    @Req() req: FireRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    let context: Context | undefined;
    try {
      context = await this.auth.authenticate(sessionToken(req));
    } catch (error) {
      if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
    }
    if (context) {
      this.auth.assertCsrf(context, req.headers['x-csrf-token']);
      await this.auth.logout(context);
    }
    res.clearCookie(AUTH_POLICY.cookieName, {
      path: '/api/v1',
      httpOnly: true,
      secure: this.auth.settings.secureCookies,
      sameSite: 'lax',
    });
  }
  @Post('auth/password-reset/request')
  @HttpCode(202)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetRequest(@Body(new V(resetRequestInputSchema)) input: ResetRequestInput) {
    return this.resets.request(input.email);
  }
  @Post('auth/password-reset/check')
  @HttpCode(200)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetCheck(@Body(new V(resetTokenInputSchema)) input: { token: string }) {
    return this.resets.check(input.token);
  }
  @Post('auth/password-reset/confirm')
  @HttpCode(200)
  @UseGuards(OriginGuard, PublicRateGuard)
  resetConfirm(@Body(new V(resetConfirmInputSchema)) input: ResetConfirmInput) {
    return this.resets.confirm(input);
  }
  @Get('notifications')
  @UseGuards(FireSessionGuard)
  notificationList(@Req() req: FireRequest, @Query(new V(paginationQuerySchema)) query: PaginationQuery) {
    return this.notifications.list(req.fire!, query);
  }
  @Patch('notifications/:id/read')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  readNotification(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.notifications.read(req.fire!, id);
  }
  @Patch('notifications/read-all')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  readNotifications(@Req() req: FireRequest) {
    return this.notifications.readAll(req.fire!);
  }
  @Get('wholesale-quotes')
  @UseGuards(FireSessionGuard)
  listWholesaleQuotes(@Req() req: FireRequest, @Query(new V(paginationQuerySchema)) query: PaginationQuery) {
    return this.domain.wholesaleQuotes(req.fire!, query);
  }
  @Get('wholesale-quotes/:id')
  @UseGuards(FireSessionGuard)
  wholesaleQuote(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.wholesaleQuote(req.fire!, id);
  }
  @Post('wholesale-quotes')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  requestWholesaleQuote(
    @Req() req: FireRequest,
    @Body(new V(wholesaleRequestSchema)) input: WholesaleQuoteRequest,
  ) {
    return this.domain.requestWholesaleQuote(req.fire!, input);
  }
  @Patch('wholesale-quotes/:id')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  answerWholesaleQuote(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(wholesaleOfferSchema)) input: WholesaleQuoteOffer,
  ) {
    return this.domain.answerWholesaleQuote(req.fire!, id, input);
  }
  @Get('producer/profile') @UseGuards(FireSessionGuard) profile(@Req() req: FireRequest) {
    return this.domain.ownProfile(req.fire!);
  }
  @Patch('producer/profile') @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard) updateProfile(
    @Req() req: FireRequest,
    @Body(new V(profileUpdateInputSchema)) input: ProfileUpdateInput,
  ) {
    return this.domain.updateProfile(req.fire!, input);
  }
  @Get('admin/users') @UseGuards(FireSessionGuard) users(
    @Req() req: FireRequest,
    @Query(new V(adminUserQuerySchema)) query: AdminUserQuery,
  ) {
    return this.domain.adminUsers(req.fire!, query);
  }
  @Get('admin/overview') @UseGuards(FireSessionGuard) adminOverview(@Req() req: FireRequest) {
    return this.domain.adminOverview(req.fire!);
  }
  @Get('admin/producers') @UseGuards(FireSessionGuard) producers(
    @Req() req: FireRequest,
    @Query(new V(adminProducerQuerySchema)) query: AdminProducerQuery,
  ) {
    return this.domain.adminProducers(req.fire!, query);
  }
  @Get('admin/producers/:id') @UseGuards(FireSessionGuard) producer(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
  ) {
    return this.domain.adminProducer(req.fire!, id);
  }
  @Patch('admin/producers/:id/status')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  moderate(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(producerStatusInputSchema)) input: ProducerStatusInput,
  ) {
    return this.domain.moderate(req.fire!, id, input);
  }
  @Get('categories') categories() {
    return this.domain.catalogs('categories');
  }
  @Get('units') units() {
    return this.domain.catalogs('units');
  }
  @Get('producer/products') @UseGuards(FireSessionGuard) products(
    @Req() req: FireRequest,
    @Query(new V(paginationQuerySchema)) query: PaginationQuery,
  ) {
    return this.domain.ownProducts(req.fire!, query);
  }
  @Get('producer/products/:id') @UseGuards(FireSessionGuard) product(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
  ) {
    return this.domain.ownProduct(req.fire!, id);
  }
  @Post('producer/products') @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard) create(
    @Req() req: FireRequest,
    @Body(new V(productCreateInputSchema)) input: ProductCreateInput,
  ) {
    return this.domain.create(req.fire!, input);
  }
  @Patch('producer/products/:id') @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard) update(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productUpdateInputSchema)) input: ProductUpdateInput,
  ) {
    return this.domain.update(req.fire!, id, input);
  }
  @Delete('producer/products/:id')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  remove(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productDeleteInputSchema)) input: ProductDeleteInput,
  ) {
    return this.domain.remove(req.fire!, id, input.version);
  }
  @Patch('producer/products/:id/visibility')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  withdraw(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(producerListingInputSchema)) input: ProducerListingInput,
  ) {
    return this.domain.withdraw(req.fire!, id, input);
  }
  @Get('admin/products') @UseGuards(FireSessionGuard) adminProducts(
    @Req() req: FireRequest,
    @Query(new V(adminProductQuerySchema)) query: AdminProductQuery,
  ) {
    return this.domain.adminProducts(req.fire!, query);
  }
  @Patch('admin/products/:id/visibility')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  hide(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productVisibilityInputSchema)) input: ProductVisibilityInput,
  ) {
    return this.domain.hide(req.fire!, id, input);
  }
  @Get('producers') publicProducers(@Query(new V(producerSearchQuerySchema)) query: ProducerSearchQuery) {
    return this.domain.producers(query);
  }
  @Get('producers/:id') publicProducer(@Param('id', new V(uuidSchema)) id: string) {
    return this.domain.producer(id);
  }
  @Get('producers/:id/products') publicProducts(
    @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(paginationQuerySchema)) query: PaginationQuery,
  ) {
    return this.domain.publicProducts(id, query);
  }
  @Get('shopping') shopping() {
    return { data: { enabled: this.domain.shoppingEnabled() } };
  }
  @Get('catalog') async catalog(@Query(new V(productSearchQuerySchema)) query: ProductSearchQuery) {
    if (!this.domain.shoppingEnabled()) return { enabled: false };
    return { enabled: true, ...await this.domain.searchProducts(query) };
  }
  @Get('products') searchProducts(
    @Query(new V(productSearchQuerySchema)) query: ProductSearchQuery,
  ) {
    return this.domain.searchProducts(query);
  }
  @Get('producer/overview') @UseGuards(FireSessionGuard) overview(@Req() req: FireRequest, @Query(new V(salesPeriodSchema)) query: { period: SalesPeriod }) {
    return this.domain.producerOverview(req.fire!, query.period);
  }
  @Get('customer/cart') @UseGuards(FireSessionGuard) cart(@Req() req: FireRequest) {
    return this.domain.customerCart(req.fire!);
  }
  @Put('customer/cart/items/:id')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  changeCart(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(cartChangeInputSchema)) input: CartChangeInput,
  ) {
    return this.domain.changeCart(req.fire!, id, input.quantity, input.increment);
  }
  @Delete('customer/cart/items/:id')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  removeCart(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.changeCart(req.fire!, id);
  }
  @Get('customer/checkout/:producerId')
  @UseGuards(FireSessionGuard)
  quote(
    @Req() req: FireRequest,
    @Param('producerId', new V(uuidSchema)) producerId: string,
    @Query(new V(checkoutDeliveryQuerySchema)) query: { deliveryOptionId?: string; productId?: string; quantity?: string },
  ) {
    const item = query.productId && query.quantity ? { productId: query.productId, quantity: query.quantity } : undefined;
    return this.domain.checkoutQuote(req.fire!, producerId, query.deliveryOptionId, item);
  }
  @Post('customer/checkout/:producerId/reservation')
  @HttpCode(200)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  reserve(
    @Req() req: FireRequest,
    @Param('producerId', new V(uuidSchema)) producerId: string,
    @Body(new V(reservationInputSchema)) input: ReservationInput,
  ) {
    return this.domain.reserve(req.fire!, producerId, input);
  }
  @Get('producer/delivery')
  @UseGuards(FireSessionGuard)
  deliverySettings(@Req() req: FireRequest) {
    return this.domain.deliverySettings(req.fire!);
  }
  @Put('producer/delivery')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  saveDeliverySettings(
    @Req() req: FireRequest,
    @Body(new V(deliverySettingsInputSchema)) input: { options: DeliveryOption[] },
  ) {
    return this.domain.deliverySettings(req.fire!, input.options);
  }
  @Post('customer/checkout')
  @HttpCode(200)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  checkout(@Req() req: FireRequest, @Body(new V(checkoutInputSchema)) input: CheckoutInput) {
    return this.domain.checkout(req.fire!, input);
  }
  @Get('customer/favorites')
  @UseGuards(FireSessionGuard)
  favorites(@Req() req: FireRequest) {
    return this.domain.favorites(req.fire!);
  }
  @Put('customer/favorites/:id')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  saveFavorite(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.saveFavorite(req.fire!, id);
  }
  @Delete('customer/favorites/:id')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  removeFavorite(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.saveFavorite(req.fire!, id, true);
  }
  @Get('customer/messages')
  @UseGuards(FireSessionGuard)
  customerInbox(@Req() req: FireRequest) {
    return this.domain.inbox(req.fire!, 'client');
  }
  @Get('customer/orders')
  @UseGuards(FireSessionGuard)
  customerOrders(
    @Req() req: FireRequest,
    @Query(new V(orderListQuerySchema)) query: OrderListQuery,
  ) {
    return this.domain.orders(req.fire!, 'client', query);
  }
  @Get('customer/orders/:id')
  @UseGuards(FireSessionGuard)
  customerOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.order(req.fire!, 'client', id);
  }
  @Post('customer/orders/:id/cancel')
  @HttpCode(200)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  cancelOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.changeOrder(req.fire!, 'client', id, { status: 'CANCELLED' });
  }
  @Put('customer/orders/:id/reviews/:productId')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  reviewProduct(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Param('productId', new V(uuidSchema)) productId: string, @Body(new V(productReviewInputSchema)) input: ProductReviewInput) {
    return this.domain.reviewProduct(req.fire!, id, productId, input);
  }

  @Put('producer/orders/:id/reviews/:productId/reply')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  replyReview(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Param('productId', new V(uuidSchema)) productId: string, @Body(new V(reviewReplySchema)) input: { reply: string }) {
    return this.domain.replyToReview(req.fire!, id, productId, input.reply);
  }

  @Get('products/:id/reviews')
  productReviews(@Param('id', new V(uuidSchema)) id: string, @Query(new V(paginationQuerySchema)) query: PaginationQuery) {
    return this.domain.productReviews(id, query);
  }

  @Post('customer/orders/:id/rating')
  @HttpCode(200)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  rateOrder(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(orderRatingInputSchema)) input: OrderRatingInput,
  ) {
    return this.domain.rateOrder(req.fire!, id, input.score);
  }
  @Post('customer/orders/:id/receipt')
  @HttpCode(200)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  receiveOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.confirmReceipt(req.fire!, id);
  }
  @Get('customer/orders/:id/messages')
  @UseGuards(FireSessionGuard)
  customerMessages(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(messageWindowSchema)) query: { limit?: number }) {
    return this.domain.orderMessages(req.fire!, 'client', id, query.limit);
  }
  @Post('customer/orders/:id/seen')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  seeCustomerOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(seenMessageSchema)) input: { lastMessageId?: string | null }) {
    return this.domain.markSeen(req.fire!, 'client', id, input.lastMessageId);
  }
  @Post('customer/orders/:id/messages')
  @HttpCode(201)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  createCustomerMessage(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(orderMessageInputSchema)) input: OrderMessageInput,
  ) {
    return this.domain.createOrderMessage(req.fire!, 'client', id, input);
  }
  @Get('producer/messages')
  @UseGuards(FireSessionGuard)
  producerInbox(@Req() req: FireRequest) {
    return this.domain.inbox(req.fire!, 'producer');
  }
  @Get('producer/orders')
  @UseGuards(FireSessionGuard)
  producerOrders(
    @Req() req: FireRequest,
    @Query(new V(orderListQuerySchema)) query: OrderListQuery,
  ) {
    return this.domain.orders(req.fire!, 'producer', query);
  }
  @Get('producer/orders/:id')
  @UseGuards(FireSessionGuard)
  producerOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.domain.order(req.fire!, 'producer', id);
  }
  @Patch('producer/orders/:id/pickup')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  savePickup(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(pickupNoteSchema)) input: { pickupNote: string }) {
    return this.domain.savePickup(req.fire!, id, input.pickupNote);
  }

  @Patch('producer/orders/:id/status')
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  changeOrderStatus(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(orderStatusUpdateSchema)) input: OrderStatusUpdate,
  ) {
    return this.domain.changeOrder(req.fire!, 'producer', id, input);
  }
  @Get('producer/orders/:id/messages')
  @UseGuards(FireSessionGuard)
  producerMessages(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(messageWindowSchema)) query: { limit?: number }) {
    return this.domain.orderMessages(req.fire!, 'producer', id, query.limit);
  }
  @Post('producer/orders/:id/seen')
  @HttpCode(204)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  seeProducerOrder(@Req() req: FireRequest, @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(seenMessageSchema)) input: { lastMessageId?: string | null }) {
    return this.domain.markSeen(req.fire!, 'producer', id, input.lastMessageId);
  }
  @Post('producer/orders/:id/messages')
  @HttpCode(201)
  @UseGuards(OriginGuard, FireSessionGuard, FireCsrfGuard)
  createProducerMessage(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(orderMessageInputSchema)) input: OrderMessageInput,
  ) {
    return this.domain.createOrderMessage(req.fire!, 'producer', id, input);
  }
  @Post('orders/:id/message-media')
  @UseGuards(FireSessionGuard, FireCsrfGuard, FireUploadGuard)
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0, parts: 1 },
  }))
  uploadMessageImage(
    @Req() req: FireRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.media.upload(req.fire!, file, 'order_message', id);
  }
  @Get('products/:id') publicDetail(@Param('id', new V(uuidSchema)) id: string) {
    return this.domain.publicDetail(id);
  }
  @Post('producer/media')
  @UseGuards(FireSessionGuard, FireCsrfGuard, FireUploadGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, parts: 2, fieldSize: 40 },
    }),
  )
  async upload(
    @Req() req: FireRequest,
    @UploadedFile() file: Express.Multer.File,
    @Body(new V(mediaUploadFieldsSchema)) input: MediaUploadFields,
  ) {
    return this.media.upload(req.fire!, file, input.purpose);
  }
  @Get('media/:id') async read(
    @Req() req: FireRequest,
    @Res() res: Response,
    @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(mediaQuerySchema)) query: MediaQuery,
  ) {
    let context: Context | undefined;
    try {
      context = await this.auth.authenticate(sessionToken(req));
    } catch (error) {
      if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
    }
    const bytes = await this.media.read(id, query.variant, context);
    res
      .set({
        'Content-Type': 'image/webp',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': 'inline',
        'Referrer-Policy': 'no-referrer',
      })
      .send(bytes);
  }
}
