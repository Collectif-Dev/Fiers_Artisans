import { Module } from '@nestjs/common';
import { ControleurSante } from './health.controller';
import { ModuleStatistiques } from '../analytics/analytics.module';

@Module({
  imports: [ModuleStatistiques],
  controllers: [ControleurSante],
})
export class ModuleSante {}
