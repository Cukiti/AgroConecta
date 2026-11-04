require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Controller, Module, Get, Post, Body } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { registerInputSchema, errorResponseSchema } = require('@agroconecta/contracts');
const { configureHttp } = require('../dist/configure-http');
const { ContractValidationPipe } = require('../dist/contracts/contract-validation.pipe');
const { HealthController } = require('../dist/health.controller');
const { PrismaService } = require('../dist/prisma.service');

test('infraestructura HTTP: contratos estrictos, errores sin secretos y health compatible', async (t) => {
  class Probe {
    echo(body) {
      return { data: { name: body.name, role: body.role } };
    }
    failure() {
      throw new Error('sensitive-database-url-and-token');
    }
  }
  Controller('probe')(Probe);
  Post('echo')(Probe.prototype, 'echo', Object.getOwnPropertyDescriptor(Probe.prototype, 'echo'));
  Body(new ContractValidationPipe(registerInputSchema))(Probe.prototype, 'echo', 0);
  Get('failure')(
    Probe.prototype,
    'failure',
    Object.getOwnPropertyDescriptor(Probe.prototype, 'failure'),
  );
  let databaseFails = false;
  class TestModule {}
  Module({
    controllers: [Probe, HealthController],
    providers: [
      {
        provide: PrismaService,
        useValue: {
          developmentMarker: {
            count: async () => {
              if (databaseFails) throw new Error('private-database-info');
              return 3;
            },
          },
        },
      },
    ],
  })(TestModule);
  const app = await NestFactory.create(TestModule, { logger: false, bodyParser: false });
  configureHttp(app);
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  const send = (body) =>
    fetch(`${base}/probe/echo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
  try {
    await t.test('ruta con pipe aplica contrato sin campos privilegiados', async () => {
      const input = {
        name: ' Ana ',
        email: 'ana@example.com',
        password: 'a long test passphrase',
        role: 'client',
      };
      const ok = await send(JSON.stringify(input));
      assert.equal(ok.status, 201);
      assert.deepEqual(await ok.json(), { data: { name: 'Ana', role: 'client' } });
      const bad = await send(JSON.stringify({ ...input, approvalStatus: 'approved' }));
      assert.equal(bad.status, 400);
      const response = errorResponseSchema.parse(await bad.json());
      assert.equal(response.error.code, 'VALIDATION_ERROR');
      assert.equal(JSON.stringify(response).includes(input.password), false);
    });
    await t.test('JSON duplicado, malformado y excesivo falla antes de llegar a DTO', async () => {
      for (const body of ['{"role":"client","role":"admin"}', '{"role":']) {
        const response = await send(body);
        assert.equal(response.status, 400);
        assert.equal(
          errorResponseSchema.parse(await response.json()).error.code,
          'VALIDATION_ERROR',
        );
      }
      const large = await send(JSON.stringify({ text: 'x'.repeat(140000) }));
      assert.equal(large.status, 413);
      assert.equal((await large.json()).error.code, 'FILE_TOO_LARGE');
    });
    await t.test(
      'errores inesperados y 404 no filtran detalles ni registran rutas de negocio falsas',
      async () => {
        const response = await fetch(`${base}/probe/failure`);
        assert.equal(response.status, 500);
        const text = await response.text();
        assert.equal(text.includes('sensitive'), false);
        const result = errorResponseSchema.parse(JSON.parse(text));
        assert.equal(result.error.code, 'INTERNAL_ERROR');
        assert.equal(response.headers.get('x-request-id'), result.error.requestId);
        assert.equal(response.headers.get('cache-control'), 'no-store');
        const notImplemented = await fetch(`${base}/api/v1/auth/me`);
        assert.equal(notImplemented.status, 404);
      },
    );
    await t.test('health mantiene éxito y 503 con el contrato diagnóstico existente', async () => {
      const success = await fetch(`${base}/health`);
      assert.deepEqual(await success.json(), { status: 'ok', database: 'ok', markers: 3 });
      databaseFails = true;
      const failure = await fetch(`${base}/health`);
      assert.equal(failure.status, 503);
      const response = await failure.json();
      assert.deepEqual(response, {
        statusCode: 503,
        message: 'PostgreSQL no está disponible',
        error: 'Service Unavailable',
      });
      assert.equal(JSON.stringify(response).includes('private-database'), false);
    });
  } finally {
    await app.close();
  }
});
