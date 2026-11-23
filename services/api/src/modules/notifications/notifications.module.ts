import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceNotifications } from './notifications.service';
import { ControleurNotifications } from './notifications.controller';
import { Notification } from './entities/notification.entity';
import { Utilisateur } from '../users/entities/user.entity';
import { ModuleNotificationsPush } from '../../common/push/push.module';

@Module({
  imports: [
    ModuleNotificationsPush,
    TypeOrmModule.forFeature([Notification, Utilisateur]),
  ],
  controllers: [ControleurNotifications],
  providers: [ServiceNotifications],
  exports: [ServiceNotifications],
})
export class ModuleNotifications {}
