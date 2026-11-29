import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { callsOnlyContactSuffix, toCurrentUser, type LoginInput, type RegisterInput } from '@agroconecta/contracts';
import type { Prisma, Session } from '../generated/prisma/client';
import { PrismaService } from '../prisma.service';
import { PasswordService } from './password.service';
import { AUTH_POLICY, AUTH_SETTINGS, AuthClock, type AuthSettings } from './auth.settings';
import { AuthError } from './auth.error';
import { AuthRateLimiter } from './auth-rate-limiter';

export type AuthUser = Prisma.UserGetPayload<{ include: { producerProfile: true } }>;
export interface AuthContext {
  user: AuthUser;
  session: Session;
  csrfToken: string;
}
type LoginDecision =
  | { kind: 'ok'; user: AuthUser; session: Session }
  | { kind: 'invalid' }
  | { kind: 'locked'; retry: number };
export const hashSessionToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly clock: AuthClock,
    private readonly limiter: AuthRateLimiter,
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettings,
  ) {}

  async register(input: RegisterInput) {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      const user = await this.prisma.$transaction(async (tx) =>
        tx.user.create({
          data: {
            name: input.name,
            emailCanonical: input.email,
            passwordHash,
            role: input.role,
            ...(input.role === 'producer'
              ? {
                  producerProfile: {
                    create: {
                      businessName: input.producer.businessName,
                      location: input.producer.location,
                      publicContact: input.producer.publicPhone ? input.producer.publicPhone + callsOnlyContactSuffix : null,
                      approvalStatus: 'pending',
                    },
                  },
                }
              : {}),
          },
        }),
      );
      return { id: user.id, role: input.role, message: 'Cuenta creada. Ya puedes iniciar sesión.' };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002')
        throw new AuthError('EMAIL_UNAVAILABLE', 409);
      throw error;
    }
  }

  private csrf(session: Session): string {
    return createHmac('sha256', this.settings.csrfSecret)
      .update(`${session.id}.${session.tokenHash}`)
      .digest('hex');
  }

  assertCsrf(context: AuthContext, supplied: unknown): void {
    if (
      typeof supplied !== 'string' ||
      !/^[0-9a-f]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(context.csrfToken, 'hex'), Buffer.from(supplied, 'hex'))
    ) {
      throw new AuthError('FORBIDDEN', 403);
    }
  }

  async login(input: LoginInput, previousToken?: string) {
    const snapshot = await this.prisma.user.findUnique({ where: { emailCanonical: input.email } });
    // Same Argon2 work for a missing account; hashes are never logged or returned.
    const verified = await this.passwords.verify(snapshot?.passwordHash ?? null, input.password);
    if (!snapshot) {
      this.limiter.check(
        `unknown:${createHash('sha256').update(input.email).digest('hex')}`,
        AUTH_POLICY.failures - 1,
      );
      throw new AuthError('INVALID_CREDENTIALS', 401);
    }
    const now = this.clock.now();
    const rawToken = randomBytes(32).toString('hex');
    const decision = await this.prisma.$transaction(async (tx): Promise<LoginDecision> => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${snapshot.id}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { id: snapshot.id },
        include: { producerProfile: true },
      });
      if (!user || !user.active) return { kind: 'invalid' };
      if (user.lockedUntil && user.lockedUntil > now)
        return {
          kind: 'locked',
          retry: Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 1000),
        };
      if (
        !verified ||
        user.passwordHash !== snapshot.passwordHash ||
        user.credentialVersion !== snapshot.credentialVersion
      ) {
        const windowActive =
          user.failureWindowStartedAt &&
          now.getTime() - user.failureWindowStartedAt.getTime() < AUTH_POLICY.failureWindowMs &&
          !user.lockedUntil;
        const count = windowActive ? user.failedLoginCount + 1 : 1;
        const lockedUntil =
          count >= AUTH_POLICY.failures ? new Date(now.getTime() + AUTH_POLICY.blockMs) : null;
        await tx.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: count,
            failureWindowStartedAt: windowActive ? user.failureWindowStartedAt : now,
            lockedUntil,
          },
        });
        return lockedUntil
          ? { kind: 'locked', retry: AUTH_POLICY.blockMs / 1000 }
          : { kind: 'invalid' };
      }
      await tx.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, failureWindowStartedAt: null, lockedUntil: null },
      });
      if (previousToken)
        await tx.session.updateMany({
          where: { tokenHash: hashSessionToken(previousToken), revokedAt: null },
          data: { revokedAt: now },
        });
      const session = await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: hashSessionToken(rawToken),
          createdAt: now,
          lastUserActivityAt: now,
          absoluteExpiresAt: new Date(now.getTime() + AUTH_POLICY.absoluteMs),
          credentialVersion: user.credentialVersion,
        },
      });
      return { kind: 'ok', user, session };
    });
    if (decision.kind === 'locked') throw new AuthError('RATE_LIMITED', 429, decision.retry);
    if (decision.kind === 'invalid') throw new AuthError('INVALID_CREDENTIALS', 401);
    return {
      rawToken,
      expiresAt: decision.session.absoluteExpiresAt,
      response: this.response(decision.user, decision.session),
    };
  }

  response(user: AuthUser, session: Session) {
    return {
      data: toCurrentUser(user),
      meta: {
        csrfToken: this.csrf(session),
        session: {
          idleExpiresAt: new Date(
            Math.min(
              session.lastUserActivityAt.getTime() + AUTH_POLICY.idleMs,
              session.absoluteExpiresAt.getTime(),
            ),
          ).toISOString(),
          absoluteExpiresAt: session.absoluteExpiresAt.toISOString(),
        },
      },
    };
  }

  async authenticate(token?: string): Promise<AuthContext> {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) throw new AuthError('UNAUTHENTICATED', 401);
    const row = await this.prisma.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: { user: { include: { producerProfile: true } } },
    });
    const now = this.clock.now();
    if (
      !row ||
      row.revokedAt ||
      !row.user.active ||
      row.credentialVersion !== row.user.credentialVersion ||
      row.absoluteExpiresAt <= now ||
      now.getTime() - row.lastUserActivityAt.getTime() >= AUTH_POLICY.idleMs
    ) {
      if (row && !row.revokedAt)
        await this.prisma.session.updateMany({
          where: { id: row.id, revokedAt: null },
          data: { revokedAt: now },
        });
      throw new AuthError('UNAUTHENTICATED', 401);
    }
    return { user: row.user, session: row, csrfToken: this.csrf(row) };
  }

  async logout(context: AuthContext): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: context.session.id, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  async rename(context: AuthContext, name: string) {
    const user = await this.prisma.user.update({
      where: { id: context.user.id },
      data: { name },
      include: { producerProfile: true },
    });
    return this.response(user, context.session);
  }

  async activity(context: AuthContext): Promise<void> {
    const now = this.clock.now();
    if (
      now.getTime() - context.session.lastUserActivityAt.getTime() <
      AUTH_POLICY.activityIntervalMs
    )
      return;
    const updated = await this.prisma.session.updateMany({
      where: {
        id: context.session.id,
        revokedAt: null,
        absoluteExpiresAt: { gt: now },
        lastUserActivityAt: { gt: new Date(now.getTime() - AUTH_POLICY.idleMs) },
        credentialVersion: context.user.credentialVersion,
        user: { active: true, credentialVersion: context.user.credentialVersion },
      },
      data: { lastUserActivityAt: now },
    });
    if (!updated.count) throw new AuthError('UNAUTHENTICATED', 401);
  }
}
