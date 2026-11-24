import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { json, type Request, type Response, type NextFunction } from 'express';
import { parseStrictJson } from '@agroconecta/contracts';
import { ApiExceptionFilter } from './contracts/api-exception.filter';

/** Call with Nest bodyParser:false so duplicate keys are inspected before parsing is lost. */
export function configureHttp(app: INestApplication): void {
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://127.0.0.1:3000', credentials: true });
  app.use(
    [
      '/api/v1/producer',
      '/api/v1/admin',
      '/api/v1/media',
      '/api/v1/producers',
      '/api/v1/products',
      '/api/v1/customer',
      '/api/v1/shopping',
      '/api/v1/notifications',
      '/api/v1/wholesale-quotes',
      '/api/v1/orders',
    ],
    (_request: Request, response: Response, next: NextFunction) => {
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Referrer-Policy', 'no-referrer');
      next();
    },
  );
  app.use('/api/v1/auth', (_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(
    json({
      limit: '128kb',
      verify: (_request, _response, buffer) => {
        parseStrictJson(buffer.toString('utf8'));
      },
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter(app.get(HttpAdapterHost)));
}
