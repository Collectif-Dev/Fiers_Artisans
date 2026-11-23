import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceStatistiques } from './analytics.service';
import { ControleurStatistiques } from './analytics.controller';
import { JournalActivite } from './entities/activity-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JournalActivite])],
  controllers: [ControleurStatistiques],
  providers: [ServiceStatistiques],
  exports: [ServiceStatistiques],
})
export class ModuleStatistiques {}
