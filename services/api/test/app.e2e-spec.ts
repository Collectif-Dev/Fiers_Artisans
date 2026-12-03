import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ControleurSante } from '../src/modules/health/health.controller';
import { ServiceStatistiques } from '../src/modules/analytics/analytics.service';

describe('ControleurSante (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [ControleurSante],
      providers: [
        {
          provide: ServiceStatistiques,
          useValue: {
            obtenirRetentionJournaux: jest
              .fn()
              .mockReturnValue({ ttlSeconds: 2_592_000 }),
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/health (GET)', () => {
    const controller = app.get(ControleurSante);
    const body = controller.check();

    expect(body).toMatchObject({
      status: 'ok',
      service: 'Fiers Artisans API',
    });
    expect(typeof body.timestamp).toBe('string');
    expect(typeof body.uptime).toBe('number');
    expect(body.analytics?.activityLogsTtl).toEqual({
      ttlSeconds: 2_592_000,
    });
  });
});
