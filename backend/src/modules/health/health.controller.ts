import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { AnalyticsService } from '../analytics/analytics.service';

@Controller('health')
export class HealthController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  @SkipThrottle()
  check() {
    const activityLogsTtl = this.analyticsService.getLogRetentionStatus();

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
