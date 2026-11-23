import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AvisService } from './avis.service';
import { AvisController, AvisArtisanController } from './avis.controller';
import { Avis } from './entities/avis.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ProfilClient } from '../users/entities/client-profile.entity';
import { Utilisateur } from '../users/entities/user.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Avis, ProfilArtisan, ProfilClient, Utilisateur]),
    NotificationsModule,
  ],
  controllers: [AvisController, AvisArtisanController],
  providers: [AvisService],
  exports: [AvisService],
})
export class AvisModule {}
