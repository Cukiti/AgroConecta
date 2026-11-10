import { randomUUID } from 'node:crypto';
import { ArgumentsHost, Catch, HttpException, type ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { errorCodeSchema, type ErrorCode } from '@agroconecta/contracts';

const defaults: Record<number, [ErrorCode, string]> = {
  400: ['VALIDATION_ERROR', 'Solicitud inválida'],
  401: ['UNAUTHENTICATED', 'Inicia sesión'],
  403: ['FORBIDDEN', 'Acceso denegado'],
  404: ['NOT_FOUND', 'Recurso no encontrado'],
  409: ['VERSION_CONFLICT', 'Conflicto de actualización'],
  413: ['FILE_TOO_LARGE', 'Archivo demasiado grande'],
  415: ['UNSUPPORTED_MEDIA', 'Formato no permitido'],
  429: ['RATE_LIMITED', 'Inténtalo más tarde'],
  503: ['DEPENDENCY_UNAVAILABLE', 'Servicio temporalmente no disponible'],
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse();
    const request = host.switchToHttp().getRequest<{ url: string }>();
    const isHttp = exception instanceof HttpException;
    const parserError = exception as { type?: string; status?: number } | null;
    const parserStatus =
      parserError?.type === 'entity.too.large'
        ? 413
        : ['entity.parse.failed', 'entity.verify.failed'].includes(parserError?.type ?? '')
          ? 400
          : undefined;
    const status = isHttp ? exception.getStatus() : (parserStatus ?? 500);
    const payload = isHttp ? exception.getResponse() : null;
    const details =
      typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : {};
    const [fallbackCode, message] = defaults[status] ?? ['INTERNAL_ERROR', 'Error interno'];
    const code = errorCodeSchema.safeParse(details.code);
    const requestId = randomUUID();
    const adapter = this.adapterHost.httpAdapter;
    // Preserve the existing health error format for the local diagnostic screen.
    if (request.url.split('?')[0] === '/health') {
      const diagnostic =
        isHttp && status === 503
          ? {
              statusCode: 503,
              message:
                process.env.DATABASE_PROVIDER === 'firestore'
                  ? 'Firestore no está disponible'
                  : 'PostgreSQL no está disponible',
              error: 'Service Unavailable',
            }
          : { statusCode: status, message, error: fallbackCode };
      adapter.reply(response, diagnostic, status);
      return;
    }
    adapter.setHeader(response, 'X-Request-Id', requestId);
    adapter.setHeader(response, 'Cache-Control', 'no-store');
    if (
      status === 429 &&
      typeof details.retryAfterSeconds === 'number' &&
      Number.isFinite(details.retryAfterSeconds)
    ) {
      adapter.setHeader(
        response,
        'Retry-After',
        String(Math.max(1, Math.ceil(details.retryAfterSeconds))),
      );
    }
    const fieldErrors = details.code === 'VALIDATION_ERROR' ? details.fieldErrors : undefined;
    const available = typeof details.available === 'string' ? details.available : undefined;
    adapter.reply(
      response,
      {
        error: {
          code: code.success ? code.data : fallbackCode,
          message,
          ...(fieldErrors ? { fieldErrors } : {}),
          ...(available ? { available } : {}),
          requestId,
        },
      },
      status,
    );
  }
}
