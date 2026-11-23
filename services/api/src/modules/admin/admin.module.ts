import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { Utilisateur } from '../users/entities/user.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ProfilClient } from '../users/entities/client-profile.entity';
import { Avis } from '../avis/entities/avis.entity';
import { ModuleVerification } from '../verification/verification.module';
import { ModuleStatistiques } from '../analytics/analytics.module';
import { ModuleNotifications } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Utilisateur, ProfilArtisan, ProfilClient, Avis]),
    ModuleVerification,
    ModuleStatistiques,
    ModuleNotifications,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
