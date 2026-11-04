import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';
import { AuthError } from './auth.error';

@Injectable()
export class PasswordService {
  private active = 0;
  private readonly waiting: Array<() => void> = [];
  private async withSlot<T>(operation: () => Promise<T>): Promise<T> {
    if (this.active >= 4) {
      if (this.waiting.length >= 64) throw new AuthError('RATE_LIMITED', 429, 1);
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else this.active++;
    try {
      return await operation();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }
  private readonly dummyHash = this.hash(randomBytes(32).toString('hex'));
  hash(password: string): Promise<string> {
    return this.withSlot(() =>
      hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }),
    );
  }
  async verify(encoded: string | null, password: string): Promise<boolean> {
    const target = encoded ?? (await this.dummyHash);
    try {
      return await this.withSlot(() => verify(target, password));
    } catch (error) {
      if (error instanceof AuthError) throw error;
      return false;
    }
  }
}
