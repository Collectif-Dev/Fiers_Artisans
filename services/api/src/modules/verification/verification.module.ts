import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceVerification } from './verification.service';
import { ControleurVerification } from './verification.controller';
import { DocumentVerification } from './entities/verification-document.entity';
import { PageDocumentVerification } from './entities/verification-document-page.entity';
import { Utilisateur } from '../users/entities/user.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentVerification,
      PageDocumentVerification,
      Utilisateur,
    ]),
    NotificationsModule,
  ],
  controllers: [ControleurVerification],
  providers: [ServiceVerification],
  exports: [ServiceVerification],
})
export class ModuleVerification {}
