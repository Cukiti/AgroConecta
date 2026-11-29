import { Controller, Get, Param, Query } from '@nestjs/common';
import { paginationQuerySchema, producerSearchQuerySchema, uuidSchema, type PaginationQuery, type ProducerSearchQuery } from '@agroconecta/contracts';
import { ContractValidationPipe as V } from '../contracts/contract-validation.pipe';
import { PublicCatalogService } from './public-catalog.service';
@Controller('api/v1')
export class PublicCatalogController {
  constructor(private readonly catalog: PublicCatalogService) {}
  @Get('shopping') shopping() {
    return { data: { enabled: false } };
  }
  @Get('catalog') market() {
    return { enabled: false };
  }
  @Get('producers') producers(@Query(new V(producerSearchQuerySchema)) query: ProducerSearchQuery) {
    return this.catalog.producers(query);
  }
  @Get('producers/:id') producer(@Param('id', new V(uuidSchema)) id: string) {
    return this.catalog.producer(id);
  }
  @Get('producers/:id/products') products(
    @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(paginationQuerySchema)) query: PaginationQuery,
  ) {
    return this.catalog.products(id, query);
  }
  @Get('products/:id') product(@Param('id', new V(uuidSchema)) id: string) {
    return this.catalog.product(id);
  }
}
