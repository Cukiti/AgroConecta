import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { FireAuth } from './auth.service';
import type { Context } from './models';
import { sessionToken } from '../auth/auth.guards';
export interface FireRequest extends Request {
  uploadUserId?: string;
  fire?: Context;
}
@Injectable()
export class FireSessionGuard implements CanActivate {
  constructor(private readonly auth: FireAuth) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<FireRequest>();
    request.fire = await this.auth.authenticate(sessionToken(request));
    return true;
  }
}
@Injectable()
export class FireCsrfGuard implements CanActivate {
  constructor(private readonly auth: FireAuth) {}
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<FireRequest>();
    this.auth.assertCsrf(request.fire!, request.headers['x-csrf-token']);
    return true;
  }
}
