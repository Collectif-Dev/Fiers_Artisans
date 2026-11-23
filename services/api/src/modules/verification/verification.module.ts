import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceVerification } from './verification.service';
import { ControleurVerification } from './verification.controller';
import { DocumentVerification } from './entities/verification-document.entity';
import { PageDocumentVerification } from './entities/verification-document-page.entity';
import { Utilisateur } from '../users/entities/user.entity';
import { ModuleNotifications } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentVerification,
      PageDocumentVerification,
      Utilisateur,
    ]),
    ModuleNotifications,
  ],
  controllers: [ControleurVerification],
  providers: [ServiceVerification],
  exports: [ServiceVerification],
})
export class ModuleVerification {}
