import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  productCreateInputSchema,
  productUpdateInputSchema,
  productDeleteInputSchema,
  producerListingInputSchema,
  productVisibilityInputSchema,
  paginationQuerySchema,
  adminProductQuerySchema,
  uuidSchema,
  type ProductCreateInput,
  type ProductUpdateInput,
  type ProductDeleteInput,
  type ProducerListingInput,
  type ProductVisibilityInput,
  type PaginationQuery,
  type AdminProductQuery,
} from '@agroconecta/contracts';
import {
  SessionGuard,
  OriginGuard,
  CsrfGuard,
  Roles,
  ProducerWrite,
  type AuthRequest,
} from '../auth/auth.guards';
import { ContractValidationPipe as V } from '../contracts/contract-validation.pipe';
import { ProductsService } from './products.service';
@Controller('api/v1')
export class CatalogsController {
  constructor(private readonly products: ProductsService) {}
  @Get('categories') categories() {
    return this.products.catalogs('category');
  }
  @Get('units') units() {
    return this.products.catalogs('unit');
  }
}
@Controller('api/v1/producer/products')
@UseGuards(SessionGuard)
@Roles('producer')
export class OwnProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() list(
    @Req() request: AuthRequest,
    @Query(new V(paginationQuerySchema)) query: PaginationQuery,
  ) {
    return this.products.list(request.auth!.user.id, query);
  }
  @Get(':id') detail(@Req() request: AuthRequest, @Param('id', new V(uuidSchema)) id: string) {
    return this.products.detail(request.auth!.user.id, id);
  }
  @Post()
  @ProducerWrite()
  @UseGuards(OriginGuard, CsrfGuard)
  create(
    @Req() request: AuthRequest,
    @Body(new V(productCreateInputSchema)) input: ProductCreateInput,
  ) {
    return this.products.create(request.auth!, input);
  }
  @Patch(':id')
  @ProducerWrite()
  @UseGuards(OriginGuard, CsrfGuard)
  update(
    @Req() request: AuthRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productUpdateInputSchema)) input: ProductUpdateInput,
  ) {
    return this.products.update(request.auth!, id, input);
  }
  @Delete(':id')
  @HttpCode(204)
  @ProducerWrite()
  @UseGuards(OriginGuard, CsrfGuard)
  remove(
    @Req() request: AuthRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productDeleteInputSchema)) input: ProductDeleteInput,
  ) {
    return this.products.remove(request.auth!, id, input.version);
  }
  @Patch(':id/visibility')
  @ProducerWrite()
  @UseGuards(OriginGuard, CsrfGuard)
  withdraw(
    @Req() request: AuthRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(producerListingInputSchema)) input: ProducerListingInput,
  ) {
    return this.products.withdraw(request.auth!, id, input);
  }
}
@Controller('api/v1/admin/products')
@UseGuards(SessionGuard)
@Roles('admin')
export class AdminProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() list(@Query(new V(adminProductQuerySchema)) query: AdminProductQuery) {
    return this.products.adminList(query);
  }
  @Patch(':id/visibility')
  @UseGuards(OriginGuard, CsrfGuard)
  hide(
    @Req() request: AuthRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(productVisibilityInputSchema)) input: ProductVisibilityInput,
  ) {
    return this.products.hide(request.auth!, id, input);
  }
}
