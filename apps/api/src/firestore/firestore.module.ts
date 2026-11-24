import { Module } from '@nestjs/common';
import { FirestoreStore } from './store';
import { MarketplaceStore } from './marketplace-store';
import { SupabaseStore } from './supabase-store';
import { FireAuth } from './auth.service';
import { FireDomain } from './domain.service';
import { FireNotifications } from './notifications.service';
import { FireReset } from './reset.service';
import { FireMedia } from './media.service';
import { FireController, FireHealth, FireUploadGuard } from './controller';
import { FireSessionGuard, FireCsrfGuard } from './guards';
import { PasswordService } from '../auth/password.service';
import { AUTH_SETTINGS, AuthClock, authSettings } from '../auth/auth.settings';
import { AuthRateLimiter } from '../auth/auth-rate-limiter';
import { OriginGuard, PublicRateGuard } from '../auth/auth.guards';
import { ResetMailer } from '../auth/reset-mailer';
import { UploadOriginGuard } from '../producers/profile-media.service';

@Module({
  controllers: [FireController, FireHealth],
  providers: [
    ...(process.env.DATABASE_PROVIDER === 'supabase'
      ? [SupabaseStore, { provide: MarketplaceStore, useExisting: SupabaseStore }]
      : [FirestoreStore, { provide: MarketplaceStore, useExisting: FirestoreStore }]),
    FireAuth,
    FireDomain,
    FireNotifications,
    FireReset,
    FireMedia,
    FireSessionGuard,
    FireCsrfGuard,
    FireUploadGuard,
    UploadOriginGuard,
    PasswordService,
    AuthClock,
    AuthRateLimiter,
    OriginGuard,
    PublicRateGuard,
    ResetMailer,
    { provide: AUTH_SETTINGS, useFactory: authSettings },
  ],
  exports: [MarketplaceStore, FireAuth, FireDomain, FireMedia],
})
export class FirestoreModule {}
