import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { AUTH_SETTINGS, AuthClock, authSettings } from './auth.settings';
import { OriginGuard, PublicRateGuard, SessionGuard, CsrfGuard } from './auth.guards';
import { AuthRateLimiter } from './auth-rate-limiter';
import { PasswordResetService } from './password-reset.service';
import { ResetMailer } from './reset-mailer';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordResetService,
    ResetMailer,
    PasswordService,
    AuthClock,
    AuthRateLimiter,
    OriginGuard,
    PublicRateGuard,
    SessionGuard,
    CsrfGuard,
    { provide: AUTH_SETTINGS, useFactory: authSettings },
  ],
  exports: [
    AuthService,
    AuthClock,
    SessionGuard,
    OriginGuard,
    CsrfGuard,
    AuthRateLimiter,
    AUTH_SETTINGS,
  ],
})
export class AuthModule {}
