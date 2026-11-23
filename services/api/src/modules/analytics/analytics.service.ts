import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { ServiceTempsReelAdministration } from '../../common/realtime/admin-realtime.service';
import { JournalActivite } from './entities/activity-log.entity';

@Injectable()
export class ServiceStatistiques {
  private readonly logger = new Logger(ServiceStatistiques.name);
  static readonly dureeConservationJournauxSecondes = 1209600;

  constructor(
    @InjectRepository(JournalActivite)
    private readonly depotJournauxActivite: Repository<JournalActivite>,
    private readonly adminRealtimeService: ServiceTempsReelAdministration,
  ) {}

  async journaliserActivite(data: {
    actorId: string;
    action: string;
    targetId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      const created = await this.depotJournauxActivite.save(
        this.depotJournauxActivite.create({
          id: randomUUID(),
          actorId: data.actorId,
          action: data.action,
          targetId: data.targetId ?? null,
          metadata: data.metadata ?? null,
          ipAddress: data.ipAddress ?? null,
          userAgent: data.userAgent ?? null,
          timestamp: new Date(),
        }),
      );

      this.adminRealtimeService.emit('ACTIVITY_LOGGED', {
        action: created.action,
        actorId: created.actorId,
        targetId: created.targetId,
        timestamp: created.timestamp,
      });
    } catch (error) {
      // Le journal ne doit pas faire échouer l'action métier appelante.
      this.logger.warn(
        `Analytics write failed for action ${data.action}: ${error}`,
      );
    }
  }

  async compterVuesProfilDernieresHeures(
    profileId: string,
    hours: number,
  ): Promise<number> {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.depotJournauxActivite
      .createQueryBuilder('log')
      .where('log.action = :action', { action: 'PROFILE_VIEW' })
      .andWhere('log.target_id = :profileId', { profileId })
      .andWhere('log.timestamp >= :since', { since })
      .getCount();
  }

  async obtenirStatistiquesTableauBord() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentLogs = this.depotJournauxActivite
      .createQueryBuilder('log')
      .where('log.timestamp >= :since', { since: thirtyDaysAgo });

    const [totalSearches, totalProfileViews, totalContacts, recentLogins] =
      await Promise.all([
        recentLogs
          .clone()
          .andWhere('log.action = :action', { action: 'SEARCH' })
          .getCount(),
        recentLogs
          .clone()
          .andWhere('log.action = :action', { action: 'PROFILE_VIEW' })
          .getCount(),
        recentLogs
          .clone()
          .andWhere('log.action = :action', { action: 'CONTACT_CLICK' })
          .getCount(),
        recentLogs
          .clone()
          .andWhere('log.action = :action', { action: 'LOGIN' })
          .andWhere("COALESCE(log.metadata ->> 'role', '') <> 'ADMIN'")
          .getCount(),
      ]);

    return {
      period: '30_days',
      totalSearches,
      totalProfileViews,
      totalContacts,
      recentLogins,
    };
  }

  async obtenirJournaux(page = 1, limit = 50, action?: string) {
    const where = action ? { action } : {};
    const [data, total] = await Promise.all([
      this.depotJournauxActivite.find({
        where,
        order: { timestamp: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.depotJournauxActivite.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  /** Purge appelée par une commande systemd ponctuelle, pas par un worker résident. */
  async purgerJournauxExpires(): Promise<number> {
    const cutoff = new Date(
      Date.now() - ServiceStatistiques.dureeConservationJournauxSecondes * 1000,
    );
    const result = await this.depotJournauxActivite
      .createQueryBuilder()
      .delete()
      .from(JournalActivite)
      .where('timestamp < :cutoff', { cutoff })
      .execute();
    return result.affected ?? 0;
  }

  obtenirRetentionJournaux(): {
    expectedTtlSeconds: number;
    indexFound: boolean;
    strategy: string;
  } {
    return {
      expectedTtlSeconds: ServiceStatistiques.dureeConservationJournauxSecondes,
      indexFound: false,
      strategy: 'commande systemd outils/purger-journaux.ts',
    };
  }
}
