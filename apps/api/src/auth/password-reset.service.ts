import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import type { ResetConfirmInput } from '@agroconecta/contracts';
import { PrismaService } from '../prisma.service';
import { AuthError } from './auth.error';
import { AUTH_SETTINGS, AuthClock, type AuthSettings } from './auth.settings';
import { AuthRateLimiter } from './auth-rate-limiter';
import { PasswordService } from './password.service';
import { ResetMailer } from './reset-mailer';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
export const RESET_TTL_MS = 15 * 60_000;

@Injectable()
export class PasswordResetService implements OnModuleDestroy {
  private readonly logger = new Logger(PasswordResetService.name);
  private tail = Promise.resolve();
  private pending = 0;
  private accepting = true;
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly mailer: ResetMailer,
    private readonly clock: AuthClock,
    private readonly limiter: AuthRateLimiter,
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettings,
  ) {}

  request(email: string) {
    if (!this.accepting) throw new AuthError('DEPENDENCY_UNAVAILABLE', 503);
    this.mailer.assertConfigured();
    // Identical path and quota for existing, disabled and unknown accounts.
    this.limiter.check(`reset-email:${digest(email)}`, 5);
    if (this.pending >= 100) throw new AuthError('RATE_LIMITED', 429, 60);
    this.pending++;
    // Dispatch after the HTTP response; account lookup/SMTP timing cannot enumerate users.
    this.tail = this.tail.then(async () => {
      await new Promise<void>((resolve) => setImmediate(resolve));
      try {
        await this.dispatch(email);
      } catch {
        this.logger.warn('RESET_DISPATCH_FAILED: no se confirmó la entrega; puede reintentarse.');
      } finally {
        this.pending--;
      }
    });
    return {
      data: {
        message:
          'Si la cuenta puede recuperarse, recibirás un enlace. Revisa tu correo y la carpeta de spam.',
      },
    };
  }

  // Also used by shutdown and integration tests; never exposed as an HTTP operation.
  async whenIdle() {
    await this.tail;
  }
  async onModuleDestroy() {
    this.accepting = false;
    await this.whenIdle();
  }

  private async dispatch(email: string) {
    const user = await this.prisma.user.findUnique({ where: { emailCanonical: email } });
    if (!user) return;
    const token = randomBytes(32).toString('hex');
    const tokenHash = digest(token);
    const reset = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (!current.active) return null;
      const now = this.clock.now();
      await tx.passwordReset.updateMany({
        where: { userId: user.id, revokedAt: null, usedAt: null },
        data: { revokedAt: now },
      });
      return tx.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash,
          createdAt: now,
          expiresAt: new Date(now.getTime() + RESET_TTL_MS),
        },
      });
    });
    if (!reset) return;
    try {
      await this.mailer.send(
        email,
        `${this.settings.webOrigin}/restablecer-contrasena#token=${token}`,
      );
    } catch {
      await this.prisma.passwordReset.updateMany({
        where: { id: reset.id, usedAt: null, revokedAt: null },
        data: { revokedAt: this.clock.now() },
      });
      throw new Error('RESET_MAIL_FAILED');
    }
  }
  async check(token: string) {
    const candidate = await this.prisma.passwordReset.findFirst({
      where: { tokenHash: digest(token), usedAt: null, revokedAt: null, expiresAt: { gt: this.clock.now() }, user: { active: true } },
      select: { id: true },
    });
    return { data: { valid: candidate !== null } };
  }

  async confirm(input: ResetConfirmInput) {
    const tokenHash = digest(input.token);
    const candidate = await this.prisma.passwordReset.findUnique({ where: { tokenHash } });
    const now = this.clock.now();
    if (!candidate || candidate.usedAt || candidate.revokedAt || candidate.expiresAt <= now)
      throw new AuthError('INVALID_RESET_TOKEN', 400);
    const passwordHash = await this.passwords.hash(input.password);
    await this.prisma.$transaction(async (tx) => {
      // Same lock order as login and new reset requests. Recheck after hashing/waiting.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${candidate.userId}::uuid FOR UPDATE`;
      const current = await tx.user.findUniqueOrThrow({ where: { id: candidate.userId } });
      const usedAt = this.clock.now();
      if (!current.active) throw new AuthError('INVALID_RESET_TOKEN', 400);
      const consumed = await tx.passwordReset.updateMany({
        where: {
          id: candidate.id,
          tokenHash,
          usedAt: null,
          revokedAt: null,
          expiresAt: { gt: usedAt },
        },
        data: { usedAt },
      });
      if (consumed.count !== 1) throw new AuthError('INVALID_RESET_TOKEN', 400);
      await tx.user.update({
        where: { id: current.id },
        data: {
          passwordHash,
          credentialVersion: { increment: 1 },
          failedLoginCount: 0,
          failureWindowStartedAt: null,
          lockedUntil: null,
        },
      });
      await tx.session.updateMany({
        where: { userId: current.id, revokedAt: null },
        data: { revokedAt: usedAt },
      });
      await tx.passwordReset.updateMany({
        where: { userId: current.id, usedAt: null, revokedAt: null },
        data: { revokedAt: usedAt },
      });
    });
    return { data: { message: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' } };
  }
}
