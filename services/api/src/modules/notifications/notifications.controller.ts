import { Controller, Get, Put, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ServiceNotifications } from './notifications.service';
import { CurrentUser } from '../../common/decorators';
import { GardeTelephoneVerifie } from '../../common/guards';

@Controller('notifications')
@UseGuards(AuthGuard('jwt'), GardeTelephoneVerifie)
export class ControleurNotifications {
  constructor(private readonly notificationsService: ServiceNotifications) {}

  @Get()
  getNotifications(
    @CurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.notificationsService.getUserNotifications(
      userId,
      page || 1,
      limit || 20,
    );
  }

  @Get('unread-count')
  getUnreadCount(@CurrentUser('id') userId: string) {
    return this.notificationsService.getUnreadCount(userId);
  }

  @Get('badge-counts')
  getBadgeCounts(@CurrentUser('id') userId: string) {
    return this.notificationsService.getBadgeCounts(userId);
  }

  @Put(':id/read')
  markAsRead(
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return this.notificationsService.markAsRead(userId, notificationId);
  }

  @Put('read-all')
  markAllAsRead(@CurrentUser('id') userId: string) {
    return this.notificationsService.markAllAsRead(userId);
  }
}
