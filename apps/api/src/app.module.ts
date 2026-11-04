import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { DatabaseModule } from './database.module';
import { AuthModule } from './auth/auth.module';
import { ProducersModule } from './producers/producers.module';
import { FirestoreModule } from './firestore/firestore.module';

@Module({
  imports:
    process.env.DATABASE_PROVIDER === 'firestore'
      ? [FirestoreModule]
      : [DatabaseModule, AuthModule, ProducersModule],
  controllers: process.env.DATABASE_PROVIDER === 'firestore' ? [] : [HealthController],
})
export class AppModule {}
