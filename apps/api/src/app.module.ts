import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { DatabaseModule } from './database.module';
import { AuthModule } from './auth/auth.module';
import { ProducersModule } from './producers/producers.module';
import { FirestoreModule } from './firestore/firestore.module';
import { usesMarketplaceStore } from './firestore/marketplace-store';

@Module({
  imports: usesMarketplaceStore()
    ? [FirestoreModule]
    : [DatabaseModule, AuthModule, ProducersModule],
  controllers: usesMarketplaceStore() ? [] : [HealthController],
})
export class AppModule {}
