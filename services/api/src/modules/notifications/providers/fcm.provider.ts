import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert } from 'firebase-admin';
import { getMessaging } from 'firebase-admin/messaging';

type OptionsEnvoiNotification = {
  badgeCount?: number;
  androidNotificationCount?: number;
};

@Injectable()
export class FournisseurFcm implements OnModuleInit {
  private readonly logger = new Logger(FournisseurFcm.name);
  private initialized = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const projectId = this.configService.get<string>('FCM_PROJECT_ID');
    const clientEmail = this.configService.get<string>('FCM_CLIENT_EMAIL');
    const privateKey = this.configService.get<string>('FCM_PRIVATE_KEY');

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn(
        'FCM credentials not configured — push notifications disabled.',
      );
      return;
    }

    try {
      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, '\n'),
        }),
      });
      this.initialized = true;
      this.logger.log('Firebase Admin SDK initialized.');
    } catch (e) {
      this.logger.error(`FCM init failed: ${e}`);
    }
  }

  async sendToDevice(
    fcmToken: string,
    title: string,
    body: string,
    data?: Record<string, string>,
    options?: OptionsEnvoiNotification,
  ): Promise<boolean> {
    if (!this.initialized || !fcmToken) return false;

    try {
      const badgeCount =
        options?.badgeCount ?? options?.androidNotificationCount ?? 1;
      await getMessaging().send({
        token: fcmToken,
        notification: { title, body },
        data: data || {},
        android: {
          priority: 'high',
          notification: {
            channelId: 'fiers_artisans_high_importance',
            sound: 'default',
            defaultSound: true,
            defaultVibrateTimings: true,
            notificationCount: options?.androidNotificationCount ?? badgeCount,
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              sound: 'default',
              badge: badgeCount,
              contentAvailable: true,
            },
          },
        },
      });
      this.logger.debug(`Push sent to ${fcmToken.slice(0, 10)}…`);
      return true;
    } catch (error: unknown) {
      const errorCode =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof error.code === 'string'
          ? error.code
          : undefined;
      if (
        errorCode === 'messaging/registration-token-not-registered' ||
        errorCode === 'messaging/invalid-registration-token'
      ) {
        this.logger.warn(`Invalid FCM token: ${fcmToken.slice(0, 10)}…`);
      } else {
        const message =
          error instanceof Error ? error.message : 'Unknown FCM error';
        this.logger.error(`FCM send error: ${message}`);
      }
      return false;
    }
  }
}
