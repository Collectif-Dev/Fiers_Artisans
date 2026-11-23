import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ServiceUtilisateurs } from './users.service';
import {
  ControleurUtilisateurs,
  ControleurArtisanPublic,
} from './users.controller';
import { User } from './entities/user.entity';
import { ArtisanProfile } from './entities/artisan-profile.entity';
import { ClientProfile } from './entities/client-profile.entity';
import { FavoriteArtisan } from './entities/favorite-artisan.entity';
import { SousCategorie } from '../categories/entities/sous-categorie.entity';
import { AnalyticsModule } from '../analytics/analytics.module';
import { PasserelleVisibiliteCarte } from './map-visibility.gateway';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      User,
      ArtisanProfile,
      ClientProfile,
      FavoriteArtisan,
      SousCategorie,
    ]),
    AnalyticsModule,
  ],
  controllers: [ControleurUtilisateurs, ControleurArtisanPublic],
  providers: [ServiceUtilisateurs, PasserelleVisibiliteCarte],
  exports: [ServiceUtilisateurs, PasserelleVisibiliteCarte],
})
export class ModuleUtilisateurs {}
