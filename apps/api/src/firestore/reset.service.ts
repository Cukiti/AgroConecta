import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { ResetConfirmInput } from '@agroconecta/contracts';
import { FireAuth, digest } from './auth.service';
import type { EmailIndex, User, Session, Reset } from './models';
import { PasswordService } from '../auth/password.service';
import { AuthRateLimiter } from '../auth/auth-rate-limiter';
import { ResetMailer } from '../auth/reset-mailer';
import { AuthError } from '../auth/auth.error';
@Injectable()
export class FireReset implements OnModuleDestroy {
  private tail = Promise.resolve();
  private pending = 0;
  private accepting = true;
  private readonly logger = new Logger(FireReset.name);
  constructor(
    private readonly auth: FireAuth,
    private readonly passwords: PasswordService,
    private readonly mailer: ResetMailer,
    private readonly limiter: AuthRateLimiter,
  ) {}
  request(email: string) {
    if (!this.accepting) throw new AuthError('DEPENDENCY_UNAVAILABLE', 503);
    this.mailer.assertConfigured();
    this.limiter.check(`reset-email:${digest(email)}`, 5);
    if (this.pending >= 100) throw new AuthError('RATE_LIMITED', 429, 60);
    this.pending++;
    this.tail = this.tail.then(async () => {
      await new Promise<void>((done) => setImmediate(done));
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
  private async dispatch(email: string) {
    const token = randomBytes(32).toString('hex'),
      id = digest(token);
    const reset = await this.auth.store.run(async (tx) => {
      const index = await tx.get<EmailIndex>('emails', digest(email));
      const user = index ? await tx.get<User>('users', index.userId) : null;
      if (!user?.active) return null;
      const previous = await tx.list<Reset>('resets', [['userId', user.id]]);
      const now = previous.reduce((time, row) => Math.max(time, row.createdAt + 1), this.auth.now());
      const reset: Reset = {
        id,
        userId: user.id,
        tokenHash: id,
        createdAt: now,
        expiresAt: now + 15 * 60000,
        usedAt: null,
        revokedAt: null,
      };
      tx.put('resets', reset);
      return reset;
    });
    if (!reset) return;
    try {
      await this.mailer.send(
        email,
        `${this.auth.settings.webOrigin}/restablecer-contrasena#token=${token}`,
      );
    } catch {
      await this.auth.store.run(async (tx) => {
        const row = await tx.get<Reset>('resets', id);
        if (row && row.usedAt === null && row.revokedAt === null)
          tx.put('resets', { ...row, revokedAt: this.auth.now() });
      });
      throw new Error('RESET_MAIL_FAILED');
    }
    await this.auth.store.run(async (tx) => {
      const previous = await tx.list<Reset>('resets', [['userId', reset.userId]]);
      for (const row of previous)
        if (row.createdAt < reset.createdAt && row.usedAt === null && row.revokedAt === null)
          tx.put('resets', { ...row, revokedAt: this.auth.now() });
    });
  }
  async check(token: string) {
    return this.auth.store.run(async (tx) => {
      const reset = await tx.get<Reset>('resets', digest(token));
      const eligible = reset && reset.usedAt === null && reset.revokedAt === null && reset.expiresAt > this.auth.now();
      const user = eligible ? await tx.get<User>('users', reset.userId) : null;
      return { data: { valid: Boolean(user?.active) } };
    });
  }
  async confirm(input: ResetConfirmInput) {
    const id = digest(input.token);
    const candidate = await this.auth.store.run((tx) => tx.get<Reset>('resets', id));
    if (
      !candidate ||
      candidate.usedAt !== null ||
      candidate.revokedAt !== null ||
      candidate.expiresAt <= this.auth.now()
    )
      throw new AuthError('INVALID_RESET_TOKEN', 400);
    const passwordHash = await this.passwords.hash(input.password);
    await this.auth.store.run(async (tx) => {
      const reset = await tx.get<Reset>('resets', id),
        user = reset ? await tx.get<User>('users', reset.userId) : null,
        now = this.auth.now();
      if (
        !reset ||
        !user?.active ||
        reset.usedAt !== null ||
        reset.revokedAt !== null ||
        reset.expiresAt <= now
      )
        throw new AuthError('INVALID_RESET_TOKEN', 400);
      const sessions = await tx.list<Session>('sessions', [['userId', user.id]]),
        resets = await tx.list<Reset>('resets', [['userId', user.id]]);
      tx.put('users', {
        ...user,
        passwordHash,
        credentialVersion: user.credentialVersion + 1,
        failedLoginCount: 0,
        failureWindowStartedAt: null,
        lockedUntil: null,
        updatedAt: now,
      });
      for (const row of sessions)
        if (row.revokedAt === null) tx.put('sessions', { ...row, revokedAt: now });
      for (const row of resets)
        if (row.id !== id && row.usedAt === null && row.revokedAt === null)
          tx.put('resets', { ...row, revokedAt: now });
      tx.put('resets', { ...reset, usedAt: now });
    });
    return { data: { message: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' } };
  }
  async whenIdle() {
    await this.tail;
  }
  async onModuleDestroy() {
    this.accepting = false;
    await this.tail;
  }
}
