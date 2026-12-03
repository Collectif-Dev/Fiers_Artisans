/**
 * LOT 1 — Tests de sécurité et de visibilité gratuite du profil public.
 * Fichier à copier dans backend/test/ sur une copie locale du dépôt.
 * IMPORTANT : tests de cible intentionnellement ROUGES avant correction.
 * Aucune base réelle, aucun fournisseur externe, aucune donnée personnelle réelle.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { Response as SupertestResponse } from 'supertest';
import { ServiceUtilisateurs } from '../src/modules/users/users.service';
import { ControleurArtisanPublic } from '../src/modules/users/users.controller';
import { Utilisateur } from '../src/modules/users/entities/user.entity';
import { ProfilArtisan } from '../src/modules/users/entities/artisan-profile.entity';
import { ProfilClient } from '../src/modules/users/entities/client-profile.entity';
import { ArtisanFavori } from '../src/modules/users/entities/favorite-artisan.entity';
import { SousCategorie } from '../src/modules/categories/entities/sous-categorie.entity';
import { ServiceStatistiques } from '../src/modules/analytics/analytics.service';
import { PasserelleVisibiliteCarte } from '../src/modules/users/map-visibility.gateway';
import { ServiceTempsReelAdministration } from '../src/common/realtime/admin-realtime.service';
import { IntercepteurTransformation } from '../src/common/interceptors/transform.interceptor';
import { FiltreExceptionGlobal } from '../src/common/filters/global-exception.filter';

const ID_PROFIL = '11111111-1111-4111-8111-111111111111';
const ID_UTILISATEUR = '22222222-2222-4222-8222-222222222222';
const ID_ABSENT = '33333333-3333-4333-8333-333333333333';

function profilFictif(options: { compteActif?: boolean } = {}) {
  return {
    id: ID_PROFIL,
    user_id: ID_UTILISATEUR,
    first_name: 'Awa',
    last_name: 'Konan',
    category_id: '44444444-4444-4444-8444-444444444444',
    subcategory_id: '55555555-5555-4555-8555-555555555555',
    is_available: true,
    user: {
      id: ID_UTILISATEUR,
      is_active: options.compteActif ?? true,
      is_phone_verified: true,
      verification_status: 'PENDING',
      phone_number: '0700000000',
      pin_hash: '$2b$12$FAUX_HASH_PIN_RESERVE_AUX_TESTS',
      password_hash: 'FAUX_HASH_MOT_DE_PASSE_RESERVE_AUX_TESTS',
      fcm_token: 'FAUX_JETON_NOTIFICATIONS_RESERVE_AUX_TESTS',
    },
  };
}

type ProfilFictif = ReturnType<typeof profilFictif>;
type FiltreProfil = {
  id?: string;
  user?: { id?: string; is_active?: boolean };
};
type RechercheProfil = (options: {
  where?: FiltreProfil;
}) => Promise<ProfilFictif | null>;
type RequeteUtilisateur = {
  select: (...arguments_: unknown[]) => RequeteUtilisateur;
  addSelect: (...arguments_: unknown[]) => RequeteUtilisateur;
  where: (...arguments_: unknown[]) => RequeteUtilisateur;
  getRawOne: () => Promise<{
    latitude: string;
    longitude: string;
    location_updated_at: null;
  }>;
};
type CorpsProfil = {
  data: {
    id: string;
    user_id: string;
    user: { verification_status: string };
  };
};

function lireCorpsProfil(response: SupertestResponse): CorpsProfil {
  const body: unknown = response.body;
  return body as CorpsProfil;
}

describe('Lot 1 — GET /api/v1/artisan/:id', () => {
  type ServeurSupertest = Parameters<typeof request>[0];
  type ApplicationDeTest = Omit<INestApplication, 'getHttpServer'> & {
    getHttpServer(): ServeurSupertest;
  };

  let app: ApplicationDeTest;
  let profil = profilFictif();
  const rechercheProfil: jest.MockedFunction<RechercheProfil> = jest.fn();
  const journaliser = jest.fn().mockResolvedValue(undefined);

  beforeAll(async () => {
    const depotProfils = {
      findOne: rechercheProfil.mockImplementation(({ where }) => {
        if (where?.id !== undefined && where.id !== profil.id) return null;
        if (where?.user?.id !== undefined && where.user.id !== profil.user.id)
          return null;
        if (
          where?.user?.is_active !== undefined &&
          where.user.is_active !== profil.user.is_active
        )
          return null;
        return structuredClone(profil);
      }),
    };
    const depotUtilisateurs = {
      createQueryBuilder: () => {
        const requete: RequeteUtilisateur = {
          select: () => requete,
          addSelect: () => requete,
          where: () => requete,
          getRawOne: () => ({
            latitude: '5.35',
            longitude: '-3.98',
            location_updated_at: null,
          }),
        };
        return requete;
      },
    };

    const module = await Test.createTestingModule({
      controllers: [ControleurArtisanPublic],
      providers: [
        ServiceUtilisateurs,
        {
          provide: getRepositoryToken(Utilisateur),
          useValue: depotUtilisateurs,
        },
        { provide: getRepositoryToken(ProfilArtisan), useValue: depotProfils },
        { provide: getRepositoryToken(ProfilClient), useValue: {} },
        { provide: getRepositoryToken(ArtisanFavori), useValue: {} },
        { provide: getRepositoryToken(SousCategorie), useValue: {} },
        {
          provide: ServiceStatistiques,
          useValue: { journaliserActivite: journaliser },
        },
        { provide: PasserelleVisibiliteCarte, useValue: {} },
        { provide: ServiceTempsReelAdministration, useValue: {} },
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalInterceptors(new IntercepteurTransformation());
    app.useGlobalFilters(new FiltreExceptionGlobal());
    await app.init();
  });

  beforeEach(() => {
    profil = profilFictif();
    rechercheProfil.mockClear();
  });
  afterAll(async () => {
    await app.close();
  });

  it('BASELINE : accepte un ID de profil (HTTP 200)', async () => {
    const r = await request(app.getHttpServer()).get(
      `/api/v1/artisan/${ID_PROFIL}`,
    );
    expect(r.status).toBe(200);
    expect(lireCorpsProfil(r).data.id).toBe(ID_PROFIL);
  });

  it('BASELINE : accepte un ID utilisateur (contrat Flutter)', async () => {
    const r = await request(app.getHttpServer()).get(
      `/api/v1/artisan/${ID_UTILISATEUR}`,
    );
    expect(r.status).toBe(200);
    expect(lireCorpsProfil(r).data.user_id).toBe(ID_UTILISATEUR);
  });

  it('BASELINE : refuse un ID syntaxiquement invalide (HTTP 400)', async () => {
    const r = await request(app.getHttpServer()).get(
      '/api/v1/artisan/identifiant-invalide',
    );
    expect(r.status).toBe(400);
  });

  it('BASELINE : retourne 404 pour un profil inexistant', async () => {
    const r = await request(app.getHttpServer()).get(
      `/api/v1/artisan/${ID_ABSENT}`,
    );
    expect(r.status).toBe(404);
  });

  it('CIBLE S01 / SECURITE : ne divulgue jamais les secrets ou champs internes', async () => {
    const r = await request(app.getHttpServer()).get(
      `/api/v1/artisan/${ID_UTILISATEUR}`,
    );
    expect(r.status).toBe(200);
    const corps = JSON.stringify(r.body);
    for (const nomInterdit of [
      'pin_hash',
      'password_hash',
      'fcm_token',
      'refresh_token',
    ]) {
      expect(corps).not.toContain(`"${nomInterdit}"`);
    }
    expect(lireCorpsProfil(r).data.user.verification_status).toBe('PENDING');
  });

  it('CIBLE S02 / SECURITE : refuse un profil dont le compte est desactive', async () => {
    profil = profilFictif({ compteActif: false });
    for (const identifiant of [ID_PROFIL, ID_UTILISATEUR]) {
      const reponse = await request(app.getHttpServer()).get(
        `/api/v1/artisan/${identifiant}`,
      );
      expect(reponse.status).toBe(404);
    }
  });

  it('CIBLE V01 / GRATUITE : le profil public fonctionne sans paiement', async () => {
    const r = await request(app.getHttpServer()).get(
      `/api/v1/artisan/${ID_UTILISATEUR}`,
    );
    expect(r.status).toBe(200);
  });
});
