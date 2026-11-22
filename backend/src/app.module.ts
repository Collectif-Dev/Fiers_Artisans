import { Module, Type } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminRealtimeModule } from './common/realtime/admin-realtime.module';

// Config
import {
  appConfig,
  databasePostgresConfig,
  databaseMongoConfig,
  redisConfig,
  jwtConfig,
  whatsappConfig,
  waveConfig,
  minioConfig,
} from './config';

// Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { VerificationModule } from './modules/verification/verification.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { PortfolioModule } from './modules/portfolio/portfolio.module';
import { SearchModule } from './modules/search/search.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { MediaModule } from './modules/media/media.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthModule } from './modules/health/health.module';
import { DevModule } from './modules/dev/dev.module';

// Les anciennes APK restent compatibles tant que cette option est active.
// La désactivation intervient uniquement après mesure d'adoption et validation
// humaine : elle retire les routes héritées et la connexion MongoDB du processus.
const fonctionnalitesHeriteesActives =
  process.env.LEGACY_FEATURES_ENABLED !== 'false';
const cheminsMigrations = fonctionnalitesHeriteesActives
  ? [join(__dirname, 'database/migrations/*{.js,.ts}')]
  : [
      join(
        __dirname,
        'database/migrations/CreatePersistedContentTables*{.js,.ts}',
      ),
    ];
const chargerModuleHerite = (
  chemin: string,
  nomExport: string,
): Type<unknown> => {
  // Le chargement dynamique évite l'enregistrement TypeORM quand la bascule est désactivée.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const exportsDuModule = require(chemin) as Record<string, Type<unknown>>;
  return exportsDuModule[nomExport];
};
const modulesHerites: Type<unknown>[] = fonctionnalitesHeriteesActives
  ? [
      chargerModuleHerite(
        './modules/subscription/subscription.module',
        'SubscriptionModule',
      ),
      chargerModuleHerite('./modules/chat/chat.module', 'ChatModule'),
      chargerModuleHerite(
        './modules/payment-manual/payment-manual.module',
        'PaymentManualModule',
      ),
    ]
  : [];
const configurationsCommunes = [
  appConfig,
  databasePostgresConfig,
  redisConfig,
  jwtConfig,
  whatsappConfig,
  minioConfig,
];
const configurationsHeritees = fonctionnalitesHeriteesActives
  ? [databaseMongoConfig, waveConfig]
  : [];

@Module({
  imports: [
    AdminRealtimeModule,

    // ── Configuration ─────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [...configurationsCommunes, ...configurationsHeritees],
      envFilePath: ['../.env'],
    }),

    // ── PostgreSQL + PostGIS ──────────────────────────────────────
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.postgres.host'),
        port: configService.get<number>('database.postgres.port'),
        username: configService.get<string>('database.postgres.username'),
        password: configService.get<string>('database.postgres.password'),
        database: configService.get<string>('database.postgres.database'),
        autoLoadEntities: true,
        synchronize: configService.get<string>('app.nodeEnv') !== 'production',
        migrations: cheminsMigrations,
        migrationsRun: process.env.RUN_DB_MIGRATIONS === 'true',
        logging: configService.get<string>('app.nodeEnv') === 'development',
      }),
    }),

    // ── MongoDB transitoire pour les anciennes fonctionnalités ───
    ...(fonctionnalitesHeriteesActives
      ? [
          MongooseModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
              uri: configService.get<string>('database.mongo.uri'),
            }),
          }),
        ]
      : []),

    // ── Rate Limiting ─────────────────────────────────────────────
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL_MS || '60000', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '30', 10),
      },
    ]),

    // ── Scheduled Tasks ───────────────────────────────────────────
    ScheduleModule.forRoot(),

    // ── Feature Modules ───────────────────────────────────────────
    HealthModule,
    AuthModule,
    UsersModule,
    VerificationModule,
    CategoriesModule,
    PortfolioModule,
    SearchModule,
    ...modulesHerites,
    NotificationsModule,
    ReviewsModule,
    MediaModule,
    AnalyticsModule,
    AdminModule,

    // ── Dev Tools (uniquement en développement) ───────────────────
    // Conditionnel : chargé seulement si NODE_ENV=development + OTP_DEV_INSPECTOR=true
    ...(process.env.NODE_ENV === 'development' &&
    process.env.OTP_DEV_INSPECTOR === 'true'
      ? [DevModule]
      : []),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
