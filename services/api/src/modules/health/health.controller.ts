import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ServiceStatistiques } from '../analytics/analytics.service';

@Controller('health')
export class HealthController {
  constructor(private readonly analyticsService: ServiceStatistiques) {}

  @Get()
  @SkipThrottle()
  check() {
    const activityLogsTtl = this.analyticsService.obtenirRetentionJournaux();

    return {
      status: 'ok',
      service: 'Fiers Artisans API',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      analytics: {
        activityLogsTtl,
      },
    };
  }
}
