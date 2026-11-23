import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { Notification } from './entities/notification.entity';
import { Utilisateur } from '../users/entities/user.entity';
import { PushModule } from '../../common/push/push.module';

@Module({
  imports: [PushModule, TypeOrmModule.forFeature([Notification, Utilisateur])],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
