import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database.module';
import { AuthModule } from '../auth/auth.module';
import { ProducersService } from './producers.service';
import { AdminProducersController, OwnProfileController } from './producers.controller';
import { ProfileMediaController, MediaController } from './profile-media.controller';
import { ProfileMediaService, UploadOriginGuard } from './profile-media.service';
import { ProductsService } from '../products/products.service';
import { PublicCatalogService } from '../products/public-catalog.service';
import { PublicCatalogController } from '../products/public-catalog.controller';
import {
  CatalogsController,
  OwnProductsController,
  AdminProductsController,
} from '../products/products.controller';
@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [
    OwnProfileController,
    AdminProducersController,
    ProfileMediaController,
    MediaController,
    CatalogsController,
    PublicCatalogController,
    OwnProductsController,
    AdminProductsController,
  ],
  providers: [
    ProducersService,
    ProfileMediaService,
    UploadOriginGuard,
    ProductsService,
    PublicCatalogService,
  ],
})
export class ProducersModule {}
