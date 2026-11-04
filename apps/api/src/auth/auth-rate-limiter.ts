import { Injectable } from '@nestjs/common';
import { AuthClock } from './auth.settings';
import { AuthError } from './auth.error';

/** Single-instance source limiter; durable account lockout is separately persisted in User. */
@Injectable()
export class AuthRateLimiter {
  private readonly buckets = new Map<string, { count: number; expiresAt: number }>();
  constructor(private readonly clock: AuthClock) {}
  check(key: string, limit: number, windowMs = 15 * 60_000): void {
    const now = this.clock.now().getTime();
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.expiresAt <= now) {
      if (this.buckets.size >= 10000) {
        for (const [id, entry] of this.buckets) if (entry.expiresAt <= now) this.buckets.delete(id);
        if (this.buckets.size >= 10000) throw new AuthError('RATE_LIMITED', 429, 60);
      }
      bucket = { count: 0, expiresAt: now + windowMs };
      this.buckets.set(key, bucket);
    }
    bucket.count++;
    if (bucket.count > limit)
      throw new AuthError(
        'RATE_LIMITED',
        429,
        Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000)),
      );
  }
}
