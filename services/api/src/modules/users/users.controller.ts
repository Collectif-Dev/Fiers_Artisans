import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ServiceUtilisateurs } from './users.service';
import { UpdateArtisanProfileDto } from './dto/update-artisan-profile.dto';
import { UpdateClientProfileDto } from './dto/update-client-profile.dto';
import { CurrentUser } from '../../common/decorators';
import { RolesGuard, PhoneVerifiedGuard } from '../../common/guards';
import { Roles } from '../../common/decorators';
import { UpdateLocationDto } from './dto';

@Controller()
@UseGuards(AuthGuard('jwt'), PhoneVerifiedGuard)
export class ControleurUtilisateurs {
  constructor(private readonly serviceUtilisateurs: ServiceUtilisateurs) {}

  // ── FCM Token ──────────────────────────────────────────────────
  @Put('users/fcm-token')
  updateFcmToken(
    @CurrentUser('id') userId: string,
    @Body('fcmToken') fcmToken: string,
  ) {
    return this.serviceUtilisateurs.updateFcmToken(userId, fcmToken);
  }

  @Put('users/location')
  updateMyLocation(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.serviceUtilisateurs.updateUserLocation(
      userId,
      dto.lat,
      dto.lng,
      dto.city,
      dto.commune,
    );
  }

  // ── Artisan Profile ─────────────────────────────────────────────
  @Get('artisan/profile')
  @UseGuards(RolesGuard)
  @Roles('ARTISAN')
  getMyArtisanProfile(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getArtisanProfile(userId);
  }

  @Put('artisan/profile')
  @UseGuards(RolesGuard)
  @Roles('ARTISAN')
  updateMyArtisanProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateArtisanProfileDto,
  ) {
    return this.serviceUtilisateurs.updateArtisanProfile(userId, dto);
  }

  @Get('artisan/stats')
  @UseGuards(RolesGuard)
  @Roles('ARTISAN')
  getMyArtisanStats(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getArtisanStats(userId);
  }

  // ── Client Profile ──────────────────────────────────────────────
  @Get('client/profile')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  getMyClientProfile(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getClientProfile(userId);
  }

  @Put('client/profile')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  updateMyClientProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateClientProfileDto,
  ) {
    return this.serviceUtilisateurs.updateClientProfile(userId, dto);
  }

  @Get('client/favorites')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  getFavoriteArtisans(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.listFavoriteArtisans(userId);
  }

  @Get('client/favorites/:artisanUserId/status')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  getFavoriteStatus(
    @CurrentUser('id') userId: string,
    @Param('artisanUserId', ParseUUIDPipe) artisanUserId: string,
  ) {
    return this.serviceUtilisateurs.getFavoriteStatus(userId, artisanUserId);
  }

  @Put('client/favorites/:artisanUserId')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  addFavoriteArtisan(
    @CurrentUser('id') userId: string,
    @Param('artisanUserId', ParseUUIDPipe) artisanUserId: string,
  ) {
    return this.serviceUtilisateurs.setFavoriteArtisan(
      userId,
      artisanUserId,
      true,
    );
  }

  @Delete('client/favorites/:artisanUserId')
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  removeFavoriteArtisan(
    @CurrentUser('id') userId: string,
    @Param('artisanUserId', ParseUUIDPipe) artisanUserId: string,
  ) {
    return this.serviceUtilisateurs.setFavoriteArtisan(
      userId,
      artisanUserId,
      false,
    );
  }
}

@Controller('artisan')
export class ControleurArtisanPublic {
  constructor(private readonly serviceUtilisateurs: ServiceUtilisateurs) {}

  @Get(':id')
  getArtisanPublicProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.serviceUtilisateurs.getArtisanPublicProfile(id);
  }
}
