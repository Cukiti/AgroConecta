import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { callsOnlyContactSuffix, currentUserSchema, type RegisterInput, type LoginInput } from '@agroconecta/contracts';
import { MarketplaceStore, type UnitOfWork } from './marketplace-store';
import type { User, Profile, Session, EmailIndex, Context, Notification } from './models';
import { PasswordService } from '../auth/password.service';
import { AuthError } from '../auth/auth.error';
import { AuthRateLimiter } from '../auth/auth-rate-limiter';
import { AUTH_POLICY, AUTH_SETTINGS, AuthClock, type AuthSettings } from '../auth/auth.settings';
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
@Injectable()
export class FireAuth {
  constructor(
    readonly store: MarketplaceStore,
    private readonly passwords: PasswordService,
    readonly clock: AuthClock,
    private readonly limiter: AuthRateLimiter,
    @Inject(AUTH_SETTINGS) readonly settings: AuthSettings,
  ) {}
  now() {
    return this.clock.now().getTime();
  }
  csrf(session: Session) {
    return createHmac('sha256', this.settings.csrfSecret)
      .update(`${session.id}.${session.tokenHash}`)
      .digest('hex');
  }
  assertCsrf(context: Context, value: unknown) {
    if (
      typeof value !== 'string' ||
      !/^[a-f0-9]{64}$/.test(value) ||
      !timingSafeEqual(Buffer.from(value, 'hex'), Buffer.from(context.csrfToken, 'hex'))
    )
      throw new AuthError('FORBIDDEN', 403);
  }
  async rename(context: Context, name: string) {
    return this.store.run(async (tx) => {
      const actor = await this.actor(tx, context);
      const user: User = { ...actor.user, name, updatedAt: this.now() };
      tx.put('users', user);
      return this.response(user, actor.session, actor.profile);
    });
  }
  response(user: User, session: Session, profile: Profile | null) {
    return {
      data: currentUserSchema.parse({
        id: user.id,
        name: user.name,
        email: user.emailCanonical,
        role: user.role,
        producerStatus: profile?.approvalStatus,
      }),
      meta: {
        csrfToken: this.csrf(session),
        session: {
          idleExpiresAt: new Date(
            Math.min(session.lastUserActivityAt + AUTH_POLICY.idleMs, session.absoluteExpiresAt),
          ).toISOString(),
          absoluteExpiresAt: new Date(session.absoluteExpiresAt).toISOString(),
        },
      },
    };
  }
  async register(input: RegisterInput) {
    const passwordHash = await this.passwords.hash(input.password);
    return this.store.run(async (tx) => {
      const emailId = digest(input.email);
      if (await tx.get<EmailIndex>('emails', emailId))
        throw new AuthError('EMAIL_UNAVAILABLE', 409);
      const now = this.now(),
        id = randomUUID(),
        producerId = input.role === 'producer' ? randomUUID() : null;
      const administrators = input.role === 'producer' ? await tx.list<User>('users', [['role', 'admin']]) : [];
      const user: User = {
        id,
        name: input.name,
        emailCanonical: input.email,
        passwordHash,
        role: input.role,
        active: true,
        credentialVersion: 1,
        failedLoginCount: 0,
        failureWindowStartedAt: null,
        lockedUntil: null,
        createdAt: now,
        updatedAt: now,
        producerId,
      };
      tx.put('users', user);
      tx.put<EmailIndex>('emails', { id: emailId, userId: id });
      if (input.role === 'producer') {
        tx.put<Profile>('profiles', {
          id: producerId!,
          userId: id,
          businessName: input.producer.businessName,
          location: input.producer.location,
          description: '',
          publicContact: input.producer.publicPhone ? input.producer.publicPhone + callsOnlyContactSuffix : null,
          photoAssetId: null,
          approvalStatus: 'pending',
          version: 1,
          createdAt: now,
          updatedAt: now,
        });
        for (const admin of administrators) {
          if (!admin.active) continue;
          tx.put<Notification>('notifications', {
            id: randomUUID(), recipientId: admin.id, kind: 'producer_pending',
            title: 'Finca pendiente de revisión', detail: input.producer.businessName,
            href: `/admin/productores/${producerId}`, createdAt: now, readAt: null,
          });
        }
      }
      return { id, role: user.role, message: 'Cuenta creada. Ya puedes iniciar sesión.' };
    });
  }
  async login(input: LoginInput, previousToken?: string) {
    const snapshot = await this.store.run(async (tx) => {
      const index = await tx.get<EmailIndex>('emails', digest(input.email));
      return index ? tx.get<User>('users', index.userId) : null;
    });
    const valid = await this.passwords.verify(snapshot?.passwordHash ?? null, input.password);
    if (!snapshot) {
      this.limiter.check(`missing:${digest(input.email)}`, 4);
      throw new AuthError('INVALID_CREDENTIALS', 401);
    }
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = digest(rawToken);
    const outcome = await this.store.run(async (tx) => {
      const user = await tx.get<User>('users', snapshot.id);
      const now = this.now();
      if (!user || !user.active) return { kind: 'invalid' as const };
      if (user.lockedUntil && user.lockedUntil > now)
        return { kind: 'locked' as const, retry: Math.ceil((user.lockedUntil - now) / 1000) };
      if (
        user.passwordHash !== snapshot.passwordHash ||
        user.credentialVersion !== snapshot.credentialVersion
      )
        return { kind: 'invalid' as const };
      if (!valid) {
        const same =
          user.failureWindowStartedAt !== null &&
          now - user.failureWindowStartedAt < AUTH_POLICY.failureWindowMs &&
          !user.lockedUntil;
        user.failedLoginCount = same ? user.failedLoginCount + 1 : 1;
        user.failureWindowStartedAt = same ? user.failureWindowStartedAt : now;
        user.lockedUntil =
          user.failedLoginCount >= AUTH_POLICY.failures ? now + AUTH_POLICY.blockMs : null;
        user.updatedAt = now;
        tx.put('users', user);
        return user.lockedUntil
          ? { kind: 'locked' as const, retry: AUTH_POLICY.blockMs / 1000 }
          : { kind: 'invalid' as const };
      }
      const profile = user.producerId ? await tx.get<Profile>('profiles', user.producerId) : null;
      const previous =
        previousToken && /^[a-f0-9]{64}$/.test(previousToken)
          ? await tx.get<Session>('sessions', digest(previousToken))
          : null;
      if (previous) tx.put('sessions', { ...previous, revokedAt: now });
      tx.put('users', {
        ...user,
        failedLoginCount: 0,
        failureWindowStartedAt: null,
        lockedUntil: null,
        updatedAt: now,
      });
      const session: Session = {
        id: tokenHash,
        userId: user.id,
        tokenHash,
        createdAt: now,
        lastUserActivityAt: now,
        absoluteExpiresAt: now + AUTH_POLICY.absoluteMs,
        revokedAt: null,
        credentialVersion: user.credentialVersion,
      };
      // Persist only the digest, also used as the CSRF session binding.
      tx.put('sessions', session);
      return { kind: 'ok' as const, user, profile, session };
    });
    if (outcome.kind === 'invalid') throw new AuthError('INVALID_CREDENTIALS', 401);
    if (outcome.kind === 'locked') throw new AuthError('RATE_LIMITED', 429, outcome.retry);
    return {
      rawToken,
      expiresAt: new Date(outcome.session.absoluteExpiresAt),
      response: this.response(outcome.user, outcome.session, outcome.profile),
    };
  }
  async actor(
    tx: UnitOfWork,
    context: Context,
    role?: User['role'],
    write = false,
  ): Promise<Context> {
    const user = await tx.get<User>('users', context.user.id),
      session = await tx.get<Session>('sessions', context.session.tokenHash);
    const now = this.now();
    if (
      !user ||
      !user.active ||
      !session ||
      session.revokedAt !== null ||
      session.userId !== user.id ||
      session.credentialVersion !== user.credentialVersion ||
      session.absoluteExpiresAt <= now ||
      session.lastUserActivityAt + AUTH_POLICY.idleMs <= now
    )
      throw new AuthError('UNAUTHENTICATED', 401);
    if (role && user.role !== role) throw new AuthError('FORBIDDEN', 403);
    const profile = user.producerId ? await tx.get<Profile>('profiles', user.producerId) : null;
    if (role === 'producer' && !profile) throw new AuthError('NOT_FOUND', 404);
    if (write && role === 'producer' && !['pending', 'approved'].includes(profile!.approvalStatus))
      throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
    return { user, session, profile, csrfToken: this.csrf(session) };
  }
  async authenticate(rawToken?: string): Promise<Context> {
    if (!rawToken || !/^[a-f0-9]{64}$/.test(rawToken)) throw new AuthError('UNAUTHENTICATED', 401);
    const result = await this.store.run(async (tx) => {
      const session = await tx.get<Session>('sessions', digest(rawToken));
      if (!session) return null;
      const user = await tx.get<User>('users', session.userId);
      const now = this.now();
      if (
        !user ||
        !user.active ||
        session.revokedAt !== null ||
        session.credentialVersion !== user.credentialVersion ||
        session.absoluteExpiresAt <= now ||
        session.lastUserActivityAt + AUTH_POLICY.idleMs <= now
      ) {
        if (session.revokedAt === null) tx.put('sessions', { ...session, revokedAt: now });
        return null;
      }
      const profile = user.producerId ? await tx.get<Profile>('profiles', user.producerId) : null;
      return { user, session, profile, csrfToken: this.csrf(session) };
    });
    if (!result) throw new AuthError('UNAUTHENTICATED', 401);
    return result;
  }
  async logout(context: Context) {
    await this.store.run(async (tx) => {
      const session = await tx.get<Session>('sessions', context.session.tokenHash);
      if (session) tx.put('sessions', { ...session, revokedAt: this.now() });
    });
  }
  async activity(context: Context) {
    await this.store.run(async (tx) => {
      const current = await this.actor(tx, context);
      const now = this.now();
      if (now - current.session.lastUserActivityAt >= AUTH_POLICY.activityIntervalMs)
        tx.put('sessions', { ...current.session, lastUserActivityAt: now });
    });
  }
}
