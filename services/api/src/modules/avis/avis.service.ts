import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Avis } from './entities/avis.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ProfilClient } from '../users/entities/client-profile.entity';
import { CreerAvisDto } from './dto/creer-avis.dto';
import { RepondreAvisDto } from './dto/repondre-avis.dto';
import { ServiceTempsReelAdministration } from '../../common/realtime/admin-realtime.service';
import { ServiceNotifications } from '../notifications/notifications.service';

@Injectable()
export class AvisService {
  constructor(
    @InjectRepository(Avis)
    private readonly avisRepository: Repository<Avis>,
    @InjectRepository(ProfilArtisan)
    private readonly artisanProfileRepository: Repository<ProfilArtisan>,
    @InjectRepository(ProfilClient)
    private readonly clientProfileRepository: Repository<ProfilClient>,
    private readonly adminRealtimeService: ServiceTempsReelAdministration,
    private readonly notificationsService: ServiceNotifications,
  ) {}

  async create(userId: string, dto: CreerAvisDto): Promise<Avis> {
    // Récupérer le profil client
    const clientProfile = await this.clientProfileRepository.findOne({
      where: { user_id: userId },
    });
    if (!clientProfile) {
      throw new NotFoundException('Profil client non trouvé.');
    }

    // Vérifier l'unicité : un seul avis par client par artisan
    const existing = await this.avisRepository.findOne({
      where: { client_id: clientProfile.id, artisan_id: dto.artisan_id },
    });
    if (existing) {
      throw new ConflictException(
        'Vous avez déjà laissé un avis pour cet artisan.',
      );
    }

    // Créer l'avis
    const avis = this.avisRepository.create({
      client_id: clientProfile.id,
      artisan_id: dto.artisan_id,
      rating: dto.rating,
      comment: dto.comment,
    });
    const saved = await this.avisRepository.save(avis);

    // Recalculer la note moyenne de l'artisan
    await this.mettreAJourNoteArtisan(dto.artisan_id);

    this.adminRealtimeService.emit('REVIEW_CREATED', {
      reviewId: saved.id,
      artisanId: saved.artisan_id,
      clientId: saved.client_id,
      rating: saved.rating,
    });

    const artisanProfile = await this.artisanProfileRepository.findOne({
      where: { id: saved.artisan_id },
      loadEagerRelations: false,
      select: {
        id: true,
        user_id: true,
      },
    });
    if (artisanProfile?.user_id) {
      this.notificationsService
        .create({
          userId: artisanProfile.user_id,
          type: 'REVIEW_CREATED',
          title: 'Nouvel avis reçu',
          body: `Vous avez reçu une nouvelle note de ${saved.rating}/5.`,
          data: {
            reviewId: saved.id,
            artisanId: saved.artisan_id,
          },
        })
        .catch(() => {});
    }

    return saved;
  }

  async trouverParArtisan(artisanId: string): Promise<Avis[]> {
    return this.avisRepository.find({
      where: { artisan_id: artisanId },
      relations: ['client'],
      order: { created_at: 'DESC' },
    });
  }

  async repondreAUnAvis(
    artisanUserId: string,
    identifiantAvis: string,
    dto: RepondreAvisDto,
  ): Promise<Avis> {
    const artisanProfile = await this.artisanProfileRepository.findOne({
      where: { user_id: artisanUserId },
      loadEagerRelations: false,
      select: {
        id: true,
        user_id: true,
      },
    });

    if (!artisanProfile) {
      throw new NotFoundException('Profil artisan non trouvé.');
    }

    const avis = await this.avisRepository.findOne({
      where: { id: identifiantAvis, artisan_id: artisanProfile.id },
      relations: ['client'],
    });

    if (!avis) {
      throw new NotFoundException('Avis introuvable.');
    }

    if ((avis.artisan_reply ?? '').trim().length > 0) {
      throw new ConflictException('Une réponse existe déjà pour cet avis.');
    }

    avis.artisan_reply = dto.reply.trim();
    avis.artisan_reply_at = new Date();
    const saved = await this.avisRepository.save(avis);

    this.adminRealtimeService.emit('REVIEW_REPLIED', {
      reviewId: saved.id,
      artisanId: saved.artisan_id,
      clientId: saved.client_id,
    });

    const clientProfile = await this.clientProfileRepository.findOne({
      where: { id: saved.client_id },
      select: ['user_id'],
    });
    if (clientProfile?.user_id) {
      this.notificationsService
        .create({
          userId: clientProfile.user_id,
          type: 'REVIEW_UPDATED',
          title: 'Réponse à votre avis',
          body: 'Un artisan a répondu à votre avis.',
          data: {
            reviewId: saved.id,
            artisanId: saved.artisan_id,
          },
        })
        .catch(() => {});
    }

    return saved;
  }

  private async mettreAJourNoteArtisan(artisanId: string): Promise<void> {
    const result = await this.avisRepository
      .createQueryBuilder('avis')
      .select('AVG(avis.rating)', 'avg')
      .addSelect('COUNT(avis.id)', 'count')
      .where('avis.artisan_id = :artisanId', { artisanId })
      .getRawOne<{ avg: string | null; count: string | null }>();

    await this.artisanProfileRepository.update(artisanId, {
      rating_avg: parseFloat(result?.avg ?? '0') || 0,
      total_reviews: parseInt(result?.count ?? '0', 10) || 0,
    });
  }
}
