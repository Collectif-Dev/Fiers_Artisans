import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { ModuleStatistiques } from '../analytics/analytics.module';

@Module({
  imports: [ModuleStatistiques],
  controllers: [HealthController],
})
export class HealthModule {}
