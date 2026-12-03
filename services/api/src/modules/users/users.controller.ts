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
import { MettreAJourProfilArtisanDto } from './dto/update-artisan-profile.dto';
import { MettreAJourProfilClientDto } from './dto/update-client-profile.dto';
import { CurrentUser } from '../../common/decorators';
import { GardeRoles, GardeTelephoneVerifie } from '../../common/guards';
import { Roles } from '../../common/decorators';
import { MettreAJourLocalisationDto } from './dto';

@Controller()
@UseGuards(AuthGuard('jwt'), GardeTelephoneVerifie)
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
    @Body() dto: MettreAJourLocalisationDto,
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
  @UseGuards(GardeRoles)
  @Roles('ARTISAN')
  getMyArtisanProfile(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getArtisanProfile(userId);
  }

  @Put('artisan/profile')
  @UseGuards(GardeRoles)
  @Roles('ARTISAN')
  updateMyArtisanProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: MettreAJourProfilArtisanDto,
  ) {
    return this.serviceUtilisateurs.updateArtisanProfile(userId, dto);
  }

  @Get('artisan/stats')
  @UseGuards(GardeRoles)
  @Roles('ARTISAN')
  getMyArtisanStats(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getArtisanStats(userId);
  }

  // ── Client Profile ──────────────────────────────────────────────
  @Get('client/profile')
  @UseGuards(GardeRoles)
  @Roles('CLIENT')
  getMyClientProfile(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.getClientProfile(userId);
  }

  @Put('client/profile')
  @UseGuards(GardeRoles)
  @Roles('CLIENT')
  updateMyClientProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: MettreAJourProfilClientDto,
  ) {
    return this.serviceUtilisateurs.updateClientProfile(userId, dto);
  }

  @Get('client/favorites')
  @UseGuards(GardeRoles)
  @Roles('CLIENT')
  getFavoriteArtisans(@CurrentUser('id') userId: string) {
    return this.serviceUtilisateurs.listFavoriteArtisans(userId);
  }

  @Get('client/favorites/:artisanUserId/status')
  @UseGuards(GardeRoles)
  @Roles('CLIENT')
  getFavoriteStatus(
    @CurrentUser('id') userId: string,
    @Param('artisanUserId', ParseUUIDPipe) artisanUserId: string,
  ) {
    return this.serviceUtilisateurs.getFavoriteStatus(userId, artisanUserId);
  }

  @Put('client/favorites/:artisanUserId')
  @UseGuards(GardeRoles)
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
  @UseGuards(GardeRoles)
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
