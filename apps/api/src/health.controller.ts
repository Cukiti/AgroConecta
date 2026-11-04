import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      const markers = await this.prisma.developmentMarker.count(); // Breakpoint de API.
      return { status: 'ok', database: 'ok', markers };
    } catch {
      throw new ServiceUnavailableException('PostgreSQL no está disponible');
    }
  }
}
