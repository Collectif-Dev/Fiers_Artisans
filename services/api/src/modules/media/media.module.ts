import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceMedias } from './media.service';
import { ControleurMedias } from './media.controller';
import { FichierMedia } from './entities/media-file.entity';
import { Utilisateur } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FichierMedia, Utilisateur])],
  controllers: [ControleurMedias],
  providers: [ServiceMedias],
  exports: [ServiceMedias],
})
export class ModuleMedias {}
