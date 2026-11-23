import { RechercheService } from './recherche.service';

describe('RechercheService — visibilité gratuite', () => {
  it('retourne un artisan actif sans consulter un état de paiement', async () => {
    const requete = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(1),
      getRawAndEntities: jest.fn().mockResolvedValue({
        entities: [
          {
            id: 'profil-1',
            is_available: true,
            user: {
              id: 'utilisateur-1',
              phone_number: '0700000000',
              verification_status: 'PENDING',
              is_active: true,
            },
          },
        ],
        raw: [
          {
            distance_meters: '1000',
            user_latitude: '5.35',
            user_longitude: '-3.98',
            user_location_updated_at: null,
          },
        ],
      }),
    };
    const depotProfils = {
      createQueryBuilder: jest.fn().mockReturnValue(requete),
    };
    const journal = {
      journaliserActivite: jest.fn().mockResolvedValue(undefined),
    };
    const service = new RechercheService(
      depotProfils as never,
      journal as never,
    );

    const resultat = await service.rechercherArtisans({
      lat: 5.35,
      lng: -3.98,
    });

    expect(requete.where).toHaveBeenCalledWith('u.is_active = :isActive', {
      isActive: true,
    });
    expect(
      requete.andWhere.mock.calls
        .flat()
        .some((argument: unknown) => String(argument).includes('subscription')),
    ).toBe(false);
    expect(resultat.data).toHaveLength(1);
    expect(resultat.data[0].is_available).toBe(true);
  });
});
