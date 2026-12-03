import {
  Controller,
  Post,
  Body,
  UseGuards,
  Res,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../users/entities/user.entity';
import type { AppCookieConfig } from '../../config/app.config';
import { ServiceAuthentification } from './auth.service';
import {
  InscrireArtisanDto,
  InscrireClientDto,
  EnvoyerCodeDto,
  VerifierCodeDto,
  ConnexionDto,
  ConfigurerCodePinDto,
} from './dto/auth.dto';
import { CurrentUser } from '../../common/decorators';

@Controller('auth')
export class ControleurAuthentification {
  constructor(
    private readonly serviceAuthentification: ServiceAuthentification,
    private readonly configService: ConfigService,
  ) {}

  @Post('register/artisan')
  registerArtisan(@Body() dto: InscrireArtisanDto) {
    return this.serviceAuthentification.registerArtisan(dto);
  }

  @Post('register/client')
  registerClient(@Body() dto: InscrireClientDto) {
    return this.serviceAuthentification.registerClient(dto);
  }

  @Post('send-otp')
  @Throttle({ default: { limit: 3, ttl: 3600000 } })
  sendOtp(@Body() dto: EnvoyerCodeDto) {
    return this.serviceAuthentification.sendOtp(dto.phone_number);
  }

  @Post('verify-otp')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  verifyOtp(@Body() dto: VerifierCodeDto) {
    return this.serviceAuthentification.verifyOtp(dto.phone_number, dto.code);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 900000 } })
  async login(
    @Body() dto: ConnexionDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const data = await this.serviceAuthentification.login(dto);

    if (this.isAdminCookieMode(request)) {
      if (data.user.role !== UserRole.ADMIN) {
        this.clearAuthCookies(response);
        throw new ForbiddenException('Admin access only.');
      }
      this.setAuthCookies(response, data.access_token, data.refresh_token);
      return { user: data.user };
    }

    return data;
  }

  @Post('setup-pin')
  setupPin(@Body() dto: ConfigurerCodePinDto) {
    return this.serviceAuthentification.setupPin(dto);
  }

  @Post('refresh')
  @UseGuards(AuthGuard('jwt-refresh'))
  refreshToken(
    @CurrentUser('id') userId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = this.serviceAuthentification.refreshToken(userId);
    return result.then((data) => {
      if (this.isAdminCookieMode(request)) {
        if (data.user.role !== UserRole.ADMIN) {
          this.clearAuthCookies(response);
          throw new ForbiddenException('Admin access only.');
        }
        this.setAuthCookies(response, data.access_token, data.refresh_token);
        return { user: data.user };
      }

      return data;
    });
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    // Clear les cookies HttpOnly (admin-web)
    this.clearAuthCookies(response);

    // Note : Le JWT reste valide côté serveur jusqu'à son expiration
    // Pour une invalidation serveur stricte, ajouter le token à une blacklist Redis (Phase 2)
    return { message: 'Déconnexion réussie.' };
  }

  private isAdminCookieMode(request: Request): boolean {
    return request.header('x-admin-web-auth') === 'cookie';
  }

  private clearAuthCookies(response: Response) {
    const cookieConfig =
      this.configService.getOrThrow<AppCookieConfig>('app.cookie');

    response.clearCookie('admin_token', {
      httpOnly: true,
      secure: cookieConfig.secure,
      sameSite: cookieConfig.sameSite,
      domain: cookieConfig.domain,
      path: cookieConfig.path,
    });

    response.clearCookie('admin_refresh_token', {
      httpOnly: true,
      secure: cookieConfig.secure,
      sameSite: cookieConfig.sameSite,
      domain: cookieConfig.domain,
      path: cookieConfig.path,
    });
  }

  private setAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    const cookieConfig =
      this.configService.getOrThrow<AppCookieConfig>('app.cookie');

    response.cookie('admin_token', accessToken, {
      httpOnly: true,
      secure: cookieConfig.secure,
      sameSite: cookieConfig.sameSite,
      domain: cookieConfig.domain,
      path: cookieConfig.path,
      maxAge: cookieConfig.maxAgeAccess,
    });

    response.cookie('admin_refresh_token', refreshToken, {
      httpOnly: true,
      secure: cookieConfig.secure,
      sameSite: cookieConfig.sameSite,
      domain: cookieConfig.domain,
      path: cookieConfig.path,
      maxAge: cookieConfig.maxAgeRefresh,
    });
  }
}
