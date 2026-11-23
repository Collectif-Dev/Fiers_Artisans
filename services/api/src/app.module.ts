import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { ModuleTempsReelAdministration } from './common/realtime/admin-realtime.module';

// Config
import {
  appConfig,
  databasePostgresConfig,
  redisConfig,
  jwtConfig,
  whatsappConfig,
  minioConfig,
} from './config';

// Modules
import { ModuleAuthentification } from './modules/auth/auth.module';
import { ModuleUtilisateurs } from './modules/users/users.module';
import { ModuleVerification } from './modules/verification/verification.module';
import { ModuleCategories } from './modules/categories/categories.module';
import { ModulePortfolio } from './modules/portfolio/portfolio.module';
import { ModuleRecherche } from './modules/recherche/recherche.module';
import { ModuleNotifications } from './modules/notifications/notifications.module';
import { ModuleAvis } from './modules/avis/avis.module';
import { ModuleMedias } from './modules/media/media.module';
import { ModuleStatistiques } from './modules/analytics/analytics.module';
import { ModuleAdministration } from './modules/admin/admin.module';
import { ModuleSante } from './modules/health/health.module';
import { ModuleDeveloppement } from './modules/dev/dev.module';

const cheminsMigrations = [join(__dirname, 'database/migrations/*{.js,.ts}')];
const configurations = [
  appConfig,
  databasePostgresConfig,
  redisConfig,
  jwtConfig,
  whatsappConfig,
  minioConfig,
];

@Module({
  imports: [
    ModuleTempsReelAdministration,

    // ── Configuration ─────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: configurations,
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
    ModuleSante,
    ModuleAuthentification,
    ModuleUtilisateurs,
    ModuleVerification,
    ModuleCategories,
    ModulePortfolio,
    ModuleRecherche,
    ModuleNotifications,
    ModuleAvis,
    ModuleMedias,
    ModuleStatistiques,
    ModuleAdministration,

    // ── Dev Tools (uniquement en développement) ───────────────────
    // Conditionnel : chargé seulement si NODE_ENV=development + OTP_DEV_INSPECTOR=true
    ...(process.env.NODE_ENV === 'development' &&
    process.env.OTP_DEV_INSPECTOR === 'true'
      ? [ModuleDeveloppement]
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
