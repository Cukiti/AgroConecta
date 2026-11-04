import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@agroconecta/contracts';

export class AuthError extends HttpException {
  constructor(code: ErrorCode, status: number, retryAfterSeconds?: number) {
    super({ code, ...(retryAfterSeconds ? { retryAfterSeconds } : {}) }, status);
  }
}
