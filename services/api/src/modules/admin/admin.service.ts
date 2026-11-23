import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Utilisateur } from '../users/entities/user.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ProfilClient } from '../users/entities/client-profile.entity';
import { Avis } from '../avis/entities/avis.entity';
import { ServiceVerification } from '../verification/verification.service';
import { ServiceStatistiques } from '../analytics/analytics.service';
import { ExaminerDocumentDto } from '../verification/dto/review-document.dto';
import { ServiceTempsReelAdministration } from '../../common/realtime/admin-realtime.service';
import { ServiceNotifications } from '../notifications/notifications.service';

@Injectable()
export class ServiceAdministration {
  constructor(
    @InjectRepository(Utilisateur)
    private readonly userRepository: Repository<Utilisateur>,
    @InjectRepository(ProfilArtisan)
    private readonly artisanProfileRepository: Repository<ProfilArtisan>,
    @InjectRepository(ProfilClient)
    private readonly clientProfileRepository: Repository<ProfilClient>,
    @InjectRepository(Avis)
    private readonly avisRepository: Repository<Avis>,
    private readonly verificationService: ServiceVerification,
    private readonly analyticsService: ServiceStatistiques,
    private readonly adminRealtimeService: ServiceTempsReelAdministration,
    private readonly notificationsService: ServiceNotifications,
  ) {}

  async getDashboardStats() {
    const [totalClients, totalArtisans, pendingVerifications, totalReviews] =
      await Promise.all([
        this.userRepository
          .createQueryBuilder('u')
          .where('u.role = :role', { role: 'CLIENT' })
          .getCount(),
        this.artisanProfileRepository.count(),
        this.verificationService.countPendingDocuments(),
        this.avisRepository.count(),
      ]);

    return {
      totalClients,
      totalArtisans,
      pendingVerifications,
      totalReviews,
    };
  }

  private normalizePagination(
    page?: number,
    limit?: number,
  ): {
    page: number;
    limit: number;
  } {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page!)) : 1;
    const safeLimit = Number.isFinite(limit)
      ? Math.min(100, Math.max(1, Math.floor(limit!)))
      : 50;
    return { page: safePage, limit: safeLimit };
  }

  async getPendingVerifications(page?: number, limit?: number) {
    const pagination = this.normalizePagination(page, limit);
    return this.verificationService.getPendingDocumentsPaginated(
      pagination.page,
      pagination.limit,
    );
  }

  async reviewDocument(
    docId: string,
    adminId: string,
    dto: ExaminerDocumentDto,
  ) {
    return this.verificationService.reviewDocument(docId, adminId, dto);
  }

  async listArtisans(
    page?: number,
    limit?: number,
    search?: string,
    city?: string,
  ) {
    const pagination = this.normalizePagination(page, limit);
    const query = this.artisanProfileRepository
      .createQueryBuilder('ap')
      .leftJoinAndSelect('ap.user', 'user')
      .leftJoinAndSelect('ap.category', 'category')
      .leftJoinAndSelect('ap.subcategory', 'subcategory')
      .orderBy('ap.created_at', 'DESC');

    if (search?.trim()) {
      query.andWhere(
        `(ap.first_name ILIKE :search OR ap.last_name ILIKE :search OR ap.business_name ILIKE :search)`,
        { search: `%${search.trim()}%` },
      );
    }

    if (city?.trim()) {
      query.andWhere('ap.city ILIKE :city', { city: city.trim() });
    }

    const [data, total] = await query
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit)
      .getManyAndCount();

    return {
      data,
      total,
      page: pagination.page,
      limit: pagination.limit,
    };
  }

  async getAnalytics() {
    return this.analyticsService.obtenirStatistiquesTableauBord();
  }

  // ── Clients ─────────────────────────────────────────────────
  async listClients(page?: number, limit?: number, search?: string) {
    const pagination = this.normalizePagination(page, limit);
    const query = this.clientProfileRepository
      .createQueryBuilder('cp')
      .leftJoinAndSelect('cp.user', 'user')
      .orderBy('cp.created_at', 'DESC');

    if (search?.trim()) {
      query.andWhere(
        `(cp.first_name ILIKE :search OR cp.last_name ILIKE :search OR user.phone_number ILIKE :search)`,
        { search: `%${search.trim()}%` },
      );
    }

    const [data, total] = await query
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit)
      .getManyAndCount();

    return {
      data,
      total,
      page: pagination.page,
      limit: pagination.limit,
    };
  }

  // ── Avis ────────────────────────────────────────────────────
  async listAvis(page?: number, limit?: number, rating?: number) {
    const pagination = this.normalizePagination(page, limit);
    const query = this.avisRepository
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.client', 'client')
      .leftJoinAndSelect('r.artisan', 'artisan')
      .orderBy('r.created_at', 'DESC');

    if (Number.isFinite(rating)) {
      query.andWhere('r.rating = :rating', { rating });
    }

    const [data, total] = await query
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit)
      .getManyAndCount();

    return {
      data,
      total,
      page: pagination.page,
      limit: pagination.limit,
    };
  }

  async deleteAvis(identifiantAvis: string) {
    const avis = await this.avisRepository.findOne({
      where: { id: identifiantAvis },
      select: ['id', 'artisan_id', 'client_id'],
    });

    if (!avis) {
      throw new NotFoundException('Avis non trouvé.');
    }

    await this.avisRepository.delete(identifiantAvis);

    const result = await this.avisRepository
      .createQueryBuilder('avis')
      .select('AVG(avis.rating)', 'avg')
      .addSelect('COUNT(avis.id)', 'count')
      .where('avis.artisan_id = :artisanId', { artisanId: avis.artisan_id })
      .getRawOne<{ avg: string | null; count: string }>();

    await this.artisanProfileRepository.update(avis.artisan_id, {
      rating_avg: parseFloat(result?.avg ?? '0') || 0,
      total_reviews: parseInt(result?.count ?? '0', 10) || 0,
    });

    this.adminRealtimeService.emit('REVIEW_DELETED', {
      reviewId: identifiantAvis,
      artisanId: avis.artisan_id,
    });

    const [artisanProfile, clientProfile] = await Promise.all([
      this.artisanProfileRepository.findOne({
        where: { id: avis.artisan_id },
        loadEagerRelations: false,
        select: {
          id: true,
          user_id: true,
        },
      }),
      this.clientProfileRepository.findOne({
        where: { id: avis.client_id },
        select: ['user_id'],
      }),
    ]);

    if (artisanProfile?.user_id) {
      this.notificationsService
        .create({
          userId: artisanProfile.user_id,
          type: 'REVIEW_UPDATED',
          title: 'Avis supprimé',
          body: 'Un avis sur votre profil a été supprimé par la modération.',
          data: { reviewId: identifiantAvis, artisanId: avis.artisan_id },
        })
        .catch(() => {});
    }

    if (clientProfile?.user_id) {
      this.notificationsService
        .create({
          userId: clientProfile.user_id,
          type: 'REVIEW_UPDATED',
          title: 'Avis supprimé',
          body: 'Votre avis a été supprimé par la modération.',
          data: { reviewId: identifiantAvis, artisanId: avis.artisan_id },
        })
        .catch(() => {});
    }

    return { deleted: true };
  }

  // ── Activity Logs ───────────────────────────────────────────
  async getLogs(page = 1, limit = 50, action?: string) {
    return this.analyticsService.obtenirJournaux(page, limit, action);
  }
}
