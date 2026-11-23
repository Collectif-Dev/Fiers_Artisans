import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RechercheService } from './recherche.service';
import { RechercheController } from './recherche.controller';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ModuleStatistiques } from '../analytics/analytics.module';

@Module({
  imports: [TypeOrmModule.forFeature([ProfilArtisan]), ModuleStatistiques],
  controllers: [RechercheController],
  providers: [RechercheService],
})
export class RechercheModule {}
