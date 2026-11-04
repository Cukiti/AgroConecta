import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UserRole } from '@agroconecta/contracts';
import { AUTH_POLICY, AUTH_SETTINGS, type AuthSettings } from './auth.settings';
import { AuthService, type AuthContext } from './auth.service';
import { AuthError } from './auth.error';
import { AuthRateLimiter } from './auth-rate-limiter';

export interface AuthRequest extends Request {
  auth?: AuthContext;
}
export function sessionToken(request: Request): string | undefined {
  const parts = (request.headers.cookie ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${AUTH_POLICY.cookieName}=`));
  if (parts.length !== 1) return undefined;
  const token = parts[0].slice(AUTH_POLICY.cookieName.length + 1);
  return /^[0-9a-f]{64}$/.test(token) ? token : undefined;
}
export const Roles = (...roles: UserRole[]) => SetMetadata('auth:roles', roles);
export const ProducerWrite = () => SetMetadata('auth:producer-write', true);

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(AUTH_SETTINGS) private readonly settings: AuthSettings) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.headers.origin !== this.settings.webOrigin) throw new AuthError('FORBIDDEN', 403);
    if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
      throw new AuthError('UNSUPPORTED_MEDIA', 415);
    return true;
  }
}
@Injectable()
export class PublicRateGuard implements CanActivate {
  constructor(private readonly limiter: AuthRateLimiter) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const registration = request.path.endsWith('/register');
    const reset = request.path.includes('/password-reset/');
    // No trust in client-supplied X-Forwarded-For without an explicit trusted proxy setup.
    this.limiter.check(
      `${reset ? 'reset:' + request.path : registration ? 'register' : 'login'}:${request.ip}`,
      registration || reset ? 20 : 60,
    );
    return true;
  }
}
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const auth = await this.auth.authenticate(sessionToken(request));
    const roles = this.reflector.getAllAndOverride<UserRole[]>('auth:roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (roles && !roles.includes(auth.user.role)) throw new AuthError('FORBIDDEN', 403);
    if (
      this.reflector.getAllAndOverride<boolean>('auth:producer-write', [
        context.getHandler(),
        context.getClass(),
      ]) &&
      (auth.user.role !== 'producer' ||
        !auth.user.producerProfile ||
        !['pending', 'approved'].includes(auth.user.producerProfile.approvalStatus))
    ) {
      throw new AuthError('PRODUCER_NOT_ALLOWED', 403);
    }
    request.auth = auth;
    return true;
  }
}
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    if (!request.auth) throw new AuthError('UNAUTHENTICATED', 401);
    this.auth.assertCsrf(request.auth, request.headers['x-csrf-token']);
    return true;
  }
}
