import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { SignOptions } from 'jsonwebtoken';
import { ServiceAuthentification } from './auth.service';
import { ControleurAuthentification } from './auth.controller';
import { ServiceOtp } from './otp/otp.service';
import { FournisseurOtpWhatsapp } from './otp/whatsapp-otp.provider';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { Utilisateur } from '../users/entities/user.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { ProfilClient } from '../users/entities/client-profile.entity';
import { SousCategorie } from '../categories/entities/sous-categorie.entity';
import { ModuleStatistiques } from '../analytics/analytics.module';
import { ServiceConnexionCodePin } from './pin-login-guard.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('jwt.secret');
        if (!secret || secret.length < 32) {
          throw new Error(
            'FATAL: JWT_SECRET is not configured or is too short (< 32 chars). ' +
              'The JWT module cannot initialize without a secure secret. ' +
              'Application startup aborted.',
          );
        }
        return {
          secret,
          signOptions: {
            expiresIn: (configService.get<string>('jwt.accessExpiration') ||
              '15m') as SignOptions['expiresIn'],
          },
        };
      },
    }),
    TypeOrmModule.forFeature([
      Utilisateur,
      ProfilArtisan,
      ProfilClient,
      SousCategorie,
    ]),
    ModuleStatistiques,
  ],
  controllers: [ControleurAuthentification],
  providers: [
    ServiceAuthentification,
    ServiceOtp,
    ServiceConnexionCodePin,
    FournisseurOtpWhatsapp,
    JwtStrategy,
    JwtRefreshStrategy,
  ],
  exports: [ServiceAuthentification, JwtStrategy],
})
export class ModuleAuthentification {}
