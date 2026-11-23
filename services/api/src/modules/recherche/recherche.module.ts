import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RechercheService } from './recherche.service';
import { RechercheController } from './recherche.controller';
import { ArtisanProfile } from '../users/entities/artisan-profile.entity';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
  imports: [TypeOrmModule.forFeature([ArtisanProfile]), AnalyticsModule],
  controllers: [RechercheController],
  providers: [RechercheService],
})
export class RechercheModule {}
