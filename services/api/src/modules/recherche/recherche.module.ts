import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceRecherche } from './recherche.service';
import { ControleurRecherche } from './recherche.controller';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ModuleStatistiques } from '../analytics/analytics.module';

@Module({
  imports: [TypeOrmModule.forFeature([ProfilArtisan]), ModuleStatistiques],
  controllers: [ControleurRecherche],
  providers: [ServiceRecherche],
})
export class ModuleRecherche {}
