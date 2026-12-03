import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { FournisseurFcm } from './providers/fcm.provider';
import { Utilisateur } from '../users/entities/user.entity';

@Injectable()
export class ServiceNotifications {
  private readonly logger = new Logger(ServiceNotifications.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(Utilisateur)
    private readonly userRepository: Repository<Utilisateur>,
    private readonly fcmProvider: FournisseurFcm,
  ) {}

  async create(data: {
    userId: string;
    type: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }): Promise<Notification> {
    const notification = this.notificationRepository.create({
      id: randomUUID(),
      ...data,
      data: data.data ?? null,
      isRead: false,
      expireAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    const saved = await this.notificationRepository.save(notification);
    const badgeCounts = await this.getBadgeCounts(data.userId);

    // La notification est déjà durable ; l'envoi FCM est une conséquence non bloquante.
    void this.dispatchPushNotification(data, badgeCounts).catch((error) => {
      this.logger.warn(`FCM push failed for ${data.userId}: ${error}`);
    });

    return saved;
  }

  private async dispatchPushNotification(
    data: {
      userId: string;
      type: string;
      title: string;
      body: string;
      data?: Record<string, unknown>;
    },
    badgeCounts: {
      messagesUnread: number;
      notificationsUnread: number;
      totalUnread: number;
    },
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: data.userId },
      select: ['fcm_token'],
    });
    if (!user?.fcm_token) {
      return;
    }

    const stringData: Record<string, string> = {};
    if (data.data) {
      for (const [k, v] of Object.entries(data.data)) {
        stringData[k] = String(v);
      }
    }
    stringData.type = data.type;
    stringData.badgeTotal = String(badgeCounts.totalUnread);
    stringData.badgeMessages = String(badgeCounts.messagesUnread);
    stringData.badgeNotifications = String(badgeCounts.notificationsUnread);

    await this.fcmProvider.sendToDevice(
      user.fcm_token,
      data.title,
      data.body,
      stringData,
      {
        badgeCount: badgeCounts.totalUnread,
        androidNotificationCount: badgeCounts.totalUnread,
      },
    );
  }

  async getUserNotifications(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Record<string, unknown>[]; total: number }> {
    const [data, total] = await Promise.all([
      this.notificationRepository.find({
        where: { userId },
        order: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.notificationRepository.count({ where: { userId } }),
    ]);
    return { data: data.map((item) => this.toClientNotification(item)), total };
  }

  async markAsRead(userId: string, notificationId: string): Promise<void> {
    await this.notificationRepository.update(
      { id: notificationId, userId },
      { isRead: true },
    );
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepository.count({
      where: { userId, isRead: false },
    });
  }

  async getBadgeCounts(userId: string) {
    const notificationsUnread = await this.getUnreadCount(userId);
    return {
      messagesUnread: 0,
      notificationsUnread,
      totalUnread: notificationsUnread,
    };
  }

  private toClientNotification(
    notification: Notification,
  ): Record<string, unknown> {
    const plain = { ...notification };
    return {
      ...plain,
      id: notification.id,
      _id: notification.id,
    };
  }
}
