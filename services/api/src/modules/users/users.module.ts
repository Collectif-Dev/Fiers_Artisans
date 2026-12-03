import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ServiceUtilisateurs } from './users.service';
import {
  ControleurUtilisateurs,
  ControleurArtisanPublic,
} from './users.controller';
import { Utilisateur } from './entities/user.entity';
import { ProfilArtisan } from './entities/artisan-profile.entity';
import { ProfilClient } from './entities/client-profile.entity';
import { ArtisanFavori } from './entities/favorite-artisan.entity';
import { SousCategorie } from '../categories/entities/sous-categorie.entity';
import { ModuleStatistiques } from '../analytics/analytics.module';
import { PasserelleVisibiliteCarte } from './map-visibility.gateway';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      Utilisateur,
      ProfilArtisan,
      ProfilClient,
      ArtisanFavori,
      SousCategorie,
    ]),
    ModuleStatistiques,
  ],
  controllers: [ControleurUtilisateurs, ControleurArtisanPublic],
  providers: [ServiceUtilisateurs, PasserelleVisibiliteCarte],
  exports: [ServiceUtilisateurs, PasserelleVisibiliteCarte],
})
export class ModuleUtilisateurs {}
