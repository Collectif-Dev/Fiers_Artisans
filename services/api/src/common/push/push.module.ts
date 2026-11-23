import { Module } from '@nestjs/common';
import { FournisseurFcm } from '../../modules/notifications/providers/fcm.provider';

@Module({
  providers: [FournisseurFcm],
  exports: [FournisseurFcm],
})
export class ModuleNotificationsPush {}
