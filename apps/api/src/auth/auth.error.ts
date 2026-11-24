import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@agroconecta/contracts';

export class AuthError extends HttpException {
  constructor(code: ErrorCode, status: number, retryAfterSeconds?: number, available?: string) {
    super(
      {
        code,
        ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
        ...(available ? { available } : {}),
      },
      status,
    );
  }
}
