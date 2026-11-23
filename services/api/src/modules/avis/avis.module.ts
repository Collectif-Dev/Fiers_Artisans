import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AvisService } from './avis.service';
import { AvisController, AvisArtisanController } from './avis.controller';
import { Avis } from './entities/avis.entity';
import { ArtisanProfile } from '../users/entities/artisan-profile.entity';
import { ClientProfile } from '../users/entities/client-profile.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Avis, ArtisanProfile, ClientProfile, User]),
    NotificationsModule,
  ],
  controllers: [AvisController, AvisArtisanController],
  providers: [AvisService],
  exports: [AvisService],
})
export class AvisModule {}
