import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, LessThan, In } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Subscription,
  SubscriptionStatus,
} from './entities/subscription.entity';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { ArtisanProfile } from '../users/entities/artisan-profile.entity';
import { WaveProvider, WaveCheckoutSession } from './providers/wave.provider';
import { AnalyticsService } from '../analytics/analytics.service';
import { AdminRealtimeService } from '../../common/realtime/admin-realtime.service';
import { PAYMENT_PROVIDERS } from './payment-providers.config';

export interface WaveWebhookPayload {
  transaction_id?: string;
  id?: string;
  merchant_reference?: string;
  payment_status?: string;
  checkout_session_id?: string;
}
import { NotificationsService } from '../notifications/notifications.service';
import { ChatGateway } from '../chat/chat.gateway';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(ArtisanProfile)
    private readonly artisanProfileRepository: Repository<ArtisanProfile>,
    private readonly dataSource: DataSource,
    private readonly waveProvider: WaveProvider,
    private readonly analyticsService: AnalyticsService,
    private readonly adminRealtimeService: AdminRealtimeService,
    private readonly notificationsService: NotificationsService,
    private readonly chatGateway: ChatGateway,
  ) {}

  private async emitSubscriptionRealtimeEvent(params: {
    artisanUserId: string;
    artisanProfileId: string;
    subscriptionId: string;
    subscriptionStatus: SubscriptionStatus;
    paymentStatus?: PaymentStatus;
    isSubscriptionActive: boolean;
  }): Promise<void> {
    const payload = {
      artisanUserId: params.artisanUserId,
      artisanProfileId: params.artisanProfileId,
      subscriptionId: params.subscriptionId,
      subscriptionStatus: params.subscriptionStatus,
      paymentStatus: params.paymentStatus,
      isSubscriptionActive: params.isSubscriptionActive,
      updatedAt: new Date().toISOString(),
    };
    await this.chatGateway.emitUserSyncEvent(
      params.artisanUserId,
      'subscriptionStatusUpdated',
      payload,
    );
    await this.chatGateway.emitGlobalSyncEvent(
      'artisanSubscriptionUpdated',
      payload,
    );
  }

  private async notifyArtisan(
    artisanProfileId: string,
    type: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    const artisanProfile = await this.artisanProfileRepository.findOne({
      where: { id: artisanProfileId },
      loadEagerRelations: false,
      select: {
        id: true,
        user_id: true,
      },
    });
    if (!artisanProfile?.user_id) {
      return;
    }
    try {
      await this.notificationsService.create({
        userId: artisanProfile.user_id,
        type,
        title,
        body,
        data,
      });
    } catch (error) {
      this.logger.warn(
        `Notification non bloquante ignoree pour artisan=${artisanProfile.id} type=${type}: ${error}`,
      );
    }
  }

  private async loadArtisanProfilesForUser(
    userId: string,
  ): Promise<ArtisanProfile[]> {
    const profiles = await this.artisanProfileRepository.find({
      where: { user_id: userId },
      order: {
        updated_at: 'DESC',
        created_at: 'DESC',
      },
    });

    if (!profiles.length) {
      throw new NotFoundException('Profil artisan non trouvé.');
    }

    if (profiles.length > 1) {
      this.logger.error(
        `Data integrity violation: multiple artisan profiles for user=${userId} ids=${profiles
          .map((profile) => profile.id)
          .join(',')}`,
      );
    }

    return profiles;
  }

  private async findLatestSubscriptionForProfileIds(
    profileIds: string[],
    withPayments = false,
  ): Promise<Subscription | null> {
    if (!profileIds.length) {
      return null;
    }

    const [subscription] = await this.subscriptionRepository.find({
      where: { artisan_profile_id: In(profileIds) },
      relations: withPayments ? ['payments'] : [],
      order: { created_at: 'DESC' },
      take: 1,
    });

    return subscription ?? null;
  }

  private async resolveSubscriptionScope(userId: string): Promise<{
    profiles: ArtisanProfile[];
    profileIds: string[];
    preferredProfile: ArtisanProfile;
  }> {
    const profiles = await this.loadArtisanProfilesForUser(userId);
    const profileIds = profiles.map((profile) => profile.id);
    const latestSubscription =
      await this.findLatestSubscriptionForProfileIds(profileIds);
    const activeProfile = profiles.find(
      (profile) => profile.is_subscription_active,
    );
    const subscriptionProfile = latestSubscription
      ? profiles.find(
          (profile) => profile.id === latestSubscription.artisan_profile_id,
        )
      : undefined;
    const preferredProfile =
      activeProfile ?? subscriptionProfile ?? profiles[0];

    if (profiles.length > 1) {
      this.logger.warn(
        `Legacy duplicate artisan profiles resolved for user=${userId} preferredProfile=${preferredProfile.id}`,
      );
    }

    return {
      profiles,
      profileIds,
      preferredProfile,
    };
  }

  async initiatePayment(userId: string): Promise<WaveCheckoutSession> {
    const { preferredProfile: profile } =
      await this.resolveSubscriptionScope(userId);

    // Créer ou récupérer la subscription
    let subscription = await this.subscriptionRepository.findOne({
      where: { artisan_profile_id: profile.id },
    });

    if (!subscription) {
      subscription = this.subscriptionRepository.create({
        artisan_profile_id: profile.id,
        amount_fcfa: 5000,
      });
      subscription = await this.subscriptionRepository.save(subscription);
    }

    // Créer le paiement
    const payment = this.paymentRepository.create({
      subscription_id: subscription.id,
      amount_fcfa: 5000,
    });
    const savedPayment = await this.paymentRepository.save(payment);

    this.adminRealtimeService.emit('PAYMENT_UPDATED', {
      paymentId: savedPayment.id,
      subscriptionId: subscription.id,
      artisanProfileId: subscription.artisan_profile_id,
      status: savedPayment.status,
    });
    this.emitSubscriptionRealtimeEvent({
      artisanUserId: profile.user_id,
      artisanProfileId: profile.id,
      subscriptionId: subscription.id,
      subscriptionStatus: subscription.status,
      paymentStatus: savedPayment.status,
      isSubscriptionActive: profile.is_subscription_active,
    }).catch(() => {});

    // Créer la session Wave
    this.analyticsService
      .logActivity({
        actorId: userId,
        action: 'PAYMENT_ATTEMPT',
        targetId: subscription.id,
        metadata: { amount: 5000 },
      })
      .catch(() => {});

    return this.waveProvider.createCheckoutSession(subscription.id, 5000);
  }

  async handleWaveWebhook(
    payload: WaveWebhookPayload,
    rawBody: string,
    signature: string,
  ): Promise<void> {
    // 1. Vérifier la signature HMAC-SHA256
    if (!this.waveProvider.verifyWebhookSignature(rawBody, signature)) {
      throw new BadRequestException('Signature invalide.');
    }

    const transactionId = payload.transaction_id || payload.id;
    const merchantRef = payload.merchant_reference;
    if (!transactionId || !merchantRef) {
      throw new BadRequestException('Payload Wave incomplet.');
    }

    // 2. Idempotence : ignorer si déjà traité
    const existingPayment = await this.paymentRepository.findOne({
      where: { wave_transaction_id: transactionId },
    });
    if (existingPayment?.status === PaymentStatus.SUCCESS) {
      this.logger.log(`Webhook déjà traité pour transaction ${transactionId}`);
      return;
    }

    // 3. Traiter le paiement
    const subscription = await this.subscriptionRepository.findOne({
      where: { id: merchantRef },
    });
    if (!subscription) {
      this.logger.error(`Subscription non trouvée : ${merchantRef}`);
      return;
    }

    if (payload.payment_status === 'succeeded') {
      // Mettre à jour le paiement
      await this.paymentRepository.update(
        { subscription_id: subscription.id, status: PaymentStatus.PENDING },
        {
          status: PaymentStatus.SUCCESS,
          wave_transaction_id: transactionId,
          wave_checkout_id: payload.checkout_session_id,
          paid_at: new Date(),
        },
      );

      // Activer l'abonnement (30 jours)
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      await this.subscriptionRepository.update(subscription.id, {
        status: SubscriptionStatus.ACTIVE,
        starts_at: now,
        expires_at: expiresAt,
      });

      // Activer le profil artisan
      await this.artisanProfileRepository.update(
        subscription.artisan_profile_id,
        { is_subscription_active: true },
      );

      this.logger.log(
        `Abonnement activé pour artisan ${subscription.artisan_profile_id}`,
      );

      this.adminRealtimeService.emit('PAYMENT_UPDATED', {
        subscriptionId: subscription.id,
        artisanProfileId: subscription.artisan_profile_id,
        status: PaymentStatus.SUCCESS,
      });
      this.adminRealtimeService.emit('SUBSCRIPTION_UPDATED', {
        subscriptionId: subscription.id,
        artisanProfileId: subscription.artisan_profile_id,
        status: SubscriptionStatus.ACTIVE,
      });
      this.notifyArtisan(
        subscription.artisan_profile_id,
        'SUBSCRIPTION_UPDATED',
        'Abonnement activé',
        'Votre abonnement est actif pour 30 jours.',
        {
          subscriptionId: subscription.id,
          status: SubscriptionStatus.ACTIVE,
        },
      ).catch(() => {});
      const artisanProfile = await this.artisanProfileRepository.findOne({
        where: { id: subscription.artisan_profile_id },
        select: ['id', 'user_id'],
      });
      if (artisanProfile?.user_id) {
        this.emitSubscriptionRealtimeEvent({
          artisanUserId: artisanProfile.user_id,
          artisanProfileId: artisanProfile.id,
          subscriptionId: subscription.id,
          subscriptionStatus: SubscriptionStatus.ACTIVE,
          paymentStatus: PaymentStatus.SUCCESS,
          isSubscriptionActive: true,
        }).catch(() => {});
      }
    } else {
      await this.paymentRepository.update(
        { subscription_id: subscription.id, status: PaymentStatus.PENDING },
        { status: PaymentStatus.FAILED },
      );

      this.adminRealtimeService.emit('PAYMENT_UPDATED', {
        subscriptionId: subscription.id,
        artisanProfileId: subscription.artisan_profile_id,
        status: PaymentStatus.FAILED,
      });
      this.notifyArtisan(
        subscription.artisan_profile_id,
        'PAYMENT_UPDATED',
        'Paiement échoué',
        'Le paiement de votre abonnement a échoué.',
        {
          subscriptionId: subscription.id,
          status: PaymentStatus.FAILED,
        },
      ).catch(() => {});
      const artisanProfile = await this.artisanProfileRepository.findOne({
        where: { id: subscription.artisan_profile_id },
        select: ['id', 'user_id', 'is_subscription_active'],
      });
      if (artisanProfile?.user_id) {
        this.emitSubscriptionRealtimeEvent({
          artisanUserId: artisanProfile.user_id,
          artisanProfileId: artisanProfile.id,
          subscriptionId: subscription.id,
          subscriptionStatus: subscription.status,
          paymentStatus: PaymentStatus.FAILED,
          isSubscriptionActive: artisanProfile.is_subscription_active,
        }).catch(() => {});
      }
    }
  }

  async getStatus(userId: string) {
    const { profiles, profileIds, preferredProfile } =
      await this.resolveSubscriptionScope(userId);
    const subscription = await this.findLatestSubscriptionForProfileIds(
      profileIds,
      true,
    );
    const effectiveProfile = subscription
      ? (profiles.find(
          (profile) => profile.id === subscription.artisan_profile_id,
        ) ?? preferredProfile)
      : preferredProfile;

    return {
      subscription,
      is_active: effectiveProfile.is_subscription_active,
    };
  }

  getAvailableProviders() {
    return Object.entries(PAYMENT_PROVIDERS)
      .filter(([, config]) => config.enabled)
      .map(([key, config]) => ({
        id: key,
        label: config.label,
      }));
  }

  async activateSubscriptionFromManualPayment(
    subscriptionId: string,
    adminId: string,
    paymentManualId: string,
  ): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const payload = await this.dataSource.transaction(async (manager) => {
      const subscriptionRepository = manager.getRepository(Subscription);
      const artisanProfileRepository = manager.getRepository(ArtisanProfile);

      const subscription = await subscriptionRepository.findOne({
        where: { id: subscriptionId },
      });
      if (!subscription) {
        throw new NotFoundException('Abonnement introuvable.');
      }

      await subscriptionRepository.update(subscription.id, {
        status: SubscriptionStatus.ACTIVE,
        starts_at: now,
        expires_at: expiresAt,
      });

      await artisanProfileRepository.update(subscription.artisan_profile_id, {
        is_subscription_active: true,
      });

      const artisanProfile = await artisanProfileRepository.findOne({
        where: { id: subscription.artisan_profile_id },
        select: ['id', 'user_id'],
      });

      return {
        subscriptionId: subscription.id,
        artisanProfileId: subscription.artisan_profile_id,
        artisanUserId: artisanProfile?.user_id || null,
      };
    });

    this.adminRealtimeService.emit('SUBSCRIPTION_UPDATED', {
      subscriptionId: payload.subscriptionId,
      artisanProfileId: payload.artisanProfileId,
      status: SubscriptionStatus.ACTIVE,
      source: 'MANUAL_PAYMENT',
      paymentManualId,
    });

    if (payload.artisanUserId) {
      try {
        await this.notificationsService.create({
          userId: payload.artisanUserId,
          type: 'SUBSCRIPTION_UPDATED',
          title: 'Abonnement active',
          body: 'Votre abonnement manuel est actif pour 30 jours.',
          data: {
            subscriptionId: payload.subscriptionId,
            status: SubscriptionStatus.ACTIVE,
            source: 'MANUAL_PAYMENT',
            paymentManualId,
          },
        });
      } catch (error) {
        this.logger.warn(
          `Notification non bloquante ignoree pour user=${payload.artisanUserId} type=SUBSCRIPTION_UPDATED: ${error}`,
        );
      }

      this.emitSubscriptionRealtimeEvent({
        artisanUserId: payload.artisanUserId,
        artisanProfileId: payload.artisanProfileId,
        subscriptionId: payload.subscriptionId,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        isSubscriptionActive: true,
      }).catch(() => {});
    }

    this.analyticsService
      .logActivity({
        actorId: adminId,
        action: 'SUBSCRIPTION_UPDATED',
        targetId: payload.subscriptionId,
        metadata: {
          source: 'MANUAL_PAYMENT',
          paymentManualId,
        },
      })
      .catch(() => {});
  }

  async deactivateSubscriptionFromManualPayment(params: {
    subscriptionId: string;
    paymentManualId: string;
    reason: 'TRANSACTION_REJECTED' | 'TRANSACTION_EXPIRED';
    actorId?: string;
    correlationId: string;
  }): Promise<void> {
    const nextStatus =
      params.reason === 'TRANSACTION_EXPIRED'
        ? SubscriptionStatus.EXPIRED
        : SubscriptionStatus.CANCELLED;

    const payload = await this.dataSource.transaction(async (manager) => {
      const subscriptionRepository = manager.getRepository(Subscription);
      const artisanProfileRepository = manager.getRepository(ArtisanProfile);

      const subscription = await subscriptionRepository.findOne({
        where: { id: params.subscriptionId },
      });
      if (!subscription) {
        throw new NotFoundException('Abonnement introuvable.');
      }

      const artisanProfile = await artisanProfileRepository.findOne({
        where: { id: subscription.artisan_profile_id },
        select: ['id', 'user_id', 'is_subscription_active'],
      });

      if (
        subscription.status !== SubscriptionStatus.ACTIVE &&
        !artisanProfile?.is_subscription_active
      ) {
        this.logger.log(
          JSON.stringify({
            event: 'manual_payment_subscription_deactivation_noop',
            correlation_id: params.correlationId,
            subscriptionId: subscription.id,
            paymentManualId: params.paymentManualId,
            reason: params.reason,
          }),
        );

        return {
          subscriptionId: subscription.id,
          artisanProfileId: subscription.artisan_profile_id,
          artisanUserId: artisanProfile?.user_id || null,
          wasChanged: false,
          nextStatus: subscription.status,
        };
      }

      await subscriptionRepository.update(subscription.id, {
        status: nextStatus,
      });
      await artisanProfileRepository.update(subscription.artisan_profile_id, {
        is_subscription_active: false,
      });

      return {
        subscriptionId: subscription.id,
        artisanProfileId: subscription.artisan_profile_id,
        artisanUserId: artisanProfile?.user_id || null,
        wasChanged: true,
        nextStatus,
      };
    });

    if (!payload.wasChanged) {
      return;
    }

    this.adminRealtimeService.emit('SUBSCRIPTION_UPDATED', {
      subscriptionId: payload.subscriptionId,
      artisanProfileId: payload.artisanProfileId,
      status: payload.nextStatus,
      source: params.reason,
      paymentManualId: params.paymentManualId,
      correlationId: params.correlationId,
    });

    if (payload.artisanUserId) {
      try {
        await this.notificationsService.create({
          userId: payload.artisanUserId,
          type: 'SUBSCRIPTION_UPDATED',
          title:
            params.reason === 'TRANSACTION_EXPIRED'
              ? 'Abonnement desactive'
              : 'Abonnement annule',
          body:
            params.reason === 'TRANSACTION_EXPIRED'
              ? 'Votre abonnement a ete desactive car la transaction manuelle a expire.'
              : 'Votre abonnement a ete annule apres rejet de la transaction manuelle.',
          data: {
            subscriptionId: payload.subscriptionId,
            status: payload.nextStatus,
            source: params.reason,
            paymentManualId: params.paymentManualId,
            correlationId: params.correlationId,
          },
        });
      } catch (error) {
        this.logger.warn(
          `Notification non bloquante ignoree pour user=${payload.artisanUserId} type=SUBSCRIPTION_UPDATED: ${error}`,
        );
      }

      this.emitSubscriptionRealtimeEvent({
        artisanUserId: payload.artisanUserId,
        artisanProfileId: payload.artisanProfileId,
        subscriptionId: payload.subscriptionId,
        subscriptionStatus: payload.nextStatus,
        isSubscriptionActive: false,
      }).catch(() => {});
    }

    this.logger.log(
      JSON.stringify({
        event: 'manual_payment_subscription_deactivated',
        correlation_id: params.correlationId,
        subscriptionId: payload.subscriptionId,
        paymentManualId: params.paymentManualId,
        reason: params.reason,
        status: payload.nextStatus,
      }),
    );

    this.analyticsService
      .logActivity({
        actorId: params.actorId || 'system',
        action: 'SUBSCRIPTION_UPDATED',
        targetId: payload.subscriptionId,
        metadata: {
          source: params.reason,
          paymentManualId: params.paymentManualId,
          correlationId: params.correlationId,
        },
      })
      .catch(() => {});
  }

  /**
   * Cron: every day at 2 AM — deactivate expired subscriptions.
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleExpiredSubscriptions(): Promise<void> {
    const now = new Date();

    const expired = await this.subscriptionRepository.find({
      where: {
        status: SubscriptionStatus.ACTIVE,
        expires_at: LessThan(now),
      },
    });

    if (expired.length === 0) {
      this.logger.log('Cron: aucun abonnement expiré.');
      return;
    }

    for (const sub of expired) {
      await this.subscriptionRepository.update(sub.id, {
        status: SubscriptionStatus.EXPIRED,
      });
      await this.artisanProfileRepository.update(sub.artisan_profile_id, {
        is_subscription_active: false,
      });
      this.adminRealtimeService.emit('SUBSCRIPTION_UPDATED', {
        subscriptionId: sub.id,
        artisanProfileId: sub.artisan_profile_id,
        status: SubscriptionStatus.EXPIRED,
      });
      this.notifyArtisan(
        sub.artisan_profile_id,
        'SUBSCRIPTION_UPDATED',
        'Abonnement expiré',
        'Votre abonnement a expiré. Renouvelez pour rester visible.',
        {
          subscriptionId: sub.id,
          status: SubscriptionStatus.EXPIRED,
        },
      ).catch(() => {});
      const artisanProfile = await this.artisanProfileRepository.findOne({
        where: { id: sub.artisan_profile_id },
        select: ['id', 'user_id'],
      });
      if (artisanProfile?.user_id) {
        this.emitSubscriptionRealtimeEvent({
          artisanUserId: artisanProfile.user_id,
          artisanProfileId: artisanProfile.id,
          subscriptionId: sub.id,
          subscriptionStatus: SubscriptionStatus.EXPIRED,
          isSubscriptionActive: false,
        }).catch(() => {});
      }
    }

    this.logger.log(`Cron: ${expired.length} abonnement(s) désactivé(s).`);
  }
}
