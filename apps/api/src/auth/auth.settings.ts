import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export const AUTH_SETTINGS = Symbol('AUTH_SETTINGS');
export const AUTH_POLICY = {
  cookieName: process.env.AUTH_COOKIE_NAME === '__session' ? '__session' : 'agroconecta_session',
  idleMs: 30 * 60_000,
  absoluteMs: 8 * 60 * 60_000,
  failureWindowMs: 15 * 60_000,
  blockMs: 15 * 60_000,
  failures: 5,
  activityIntervalMs: 60_000,
} as const;
export interface AuthSettings {
  webOrigin: string;
  csrfSecret: string;
  secureCookies: boolean;
}
export function authSettings(): AuthSettings {
  const production = process.env.NODE_ENV === 'production';
  const webOrigin = process.env.WEB_ORIGIN ?? 'http://127.0.0.1:3000';
  const url = new URL(webOrigin);
  if (
    url.origin !== webOrigin ||
    (url.protocol !== 'https:' &&
      (production ||
        !['127.0.0.1', 'localhost'].includes(url.hostname) ||
        url.protocol !== 'http:'))
  ) {
    throw new Error(
      'WEB_ORIGIN debe ser un origen HTTPS exacto (HTTP loopback solo en desarrollo)',
    );
  }
  const configured = process.env.AUTH_CSRF_SECRET;
  if ((production || configured) && (!configured || Buffer.byteLength(configured) < 32)) {
    throw new Error('Configura AUTH_CSRF_SECRET con al menos 32 bytes');
  }
  return {
    webOrigin,
    csrfSecret: configured ?? randomBytes(32).toString('hex'),
    secureCookies: url.protocol === 'https:',
  };
}
@Injectable()
export class AuthClock {
  now(): Date {
    return new Date();
  }
}
