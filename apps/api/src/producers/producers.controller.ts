import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import {
  adminProducerQuerySchema,
  paginationQuerySchema,
  profileUpdateInputSchema,
  producerStatusInputSchema,
  uuidSchema,
  type AdminProducerQuery,
  type PaginationQuery,
  type ProfileUpdateInput,
  type ProducerStatusInput,
} from '@agroconecta/contracts';
import {
  SessionGuard,
  Roles,
  ProducerWrite,
  OriginGuard,
  CsrfGuard,
  type AuthRequest,
} from '../auth/auth.guards';
import { ContractValidationPipe as V } from '../contracts/contract-validation.pipe';
import { ProducersService } from './producers.service';

@Controller('api/v1/producer')
@UseGuards(SessionGuard)
@Roles('producer')
export class OwnProfileController {
  constructor(private readonly profiles: ProducersService) {}
  @Get('profile')
  own(@Req() request: AuthRequest) {
    return this.profiles.own(request.auth!.user.id);
  }
  @Patch('profile')
  @ProducerWrite()
  @UseGuards(OriginGuard, CsrfGuard)
  update(
    @Req() request: AuthRequest,
    @Body(new V(profileUpdateInputSchema)) input: ProfileUpdateInput,
  ) {
    return this.profiles.update(request.auth!, input);
  }
}
@Controller('api/v1/admin')
@UseGuards(SessionGuard)
@Roles('admin')
export class AdminProducersController {
  constructor(private readonly profiles: ProducersService) {}
  @Get('users')
  users(@Query(new V(paginationQuerySchema)) query: PaginationQuery) {
    return this.profiles.users(query);
  }
  @Get('producers')
  list(@Query(new V(adminProducerQuerySchema)) query: AdminProducerQuery) {
    return this.profiles.list(query);
  }
  @Get('producers/:id')
  detail(@Param('id', new V(uuidSchema)) id: string) {
    return this.profiles.detail(id);
  }
  @Patch('producers/:id/status')
  @UseGuards(OriginGuard, CsrfGuard)
  moderate(
    @Req() request: AuthRequest,
    @Param('id', new V(uuidSchema)) id: string,
    @Body(new V(producerStatusInputSchema)) input: ProducerStatusInput,
  ) {
    return this.profiles.moderate(request.auth!, id, input);
  }
}
