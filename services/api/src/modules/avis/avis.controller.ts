import {
  Controller,
  Post,
  Put,
  Get,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ServiceAvis } from './avis.service';
import { CreerAvisDto } from './dto/creer-avis.dto';
import { RepondreAvisDto } from './dto/repondre-avis.dto';
import { CurrentUser, Roles } from '../../common/decorators';
import { GardeRoles, GardeTelephoneVerifie } from '../../common/guards';

@Controller('reviews')
@UseGuards(AuthGuard('jwt'), GardeTelephoneVerifie)
export class ControleurAvis {
  constructor(private readonly avisService: ServiceAvis) {}

  @Post()
  @UseGuards(GardeRoles)
  @Roles('CLIENT')
  create(@CurrentUser('id') userId: string, @Body() dto: CreerAvisDto) {
    return this.avisService.create(userId, dto);
  }

  @Put(':reviewId/reply')
  @UseGuards(GardeRoles)
  @Roles('ARTISAN')
  repondreAUnAvis(
    @CurrentUser('id') userId: string,
    @Param('reviewId', ParseUUIDPipe) identifiantAvis: string,
    @Body() dto: RepondreAvisDto,
  ) {
    return this.avisService.repondreAUnAvis(userId, identifiantAvis, dto);
  }
}

@Controller('artisan')
export class ControleurAvisArtisan {
  constructor(private readonly avisService: ServiceAvis) {}

  @Get(':id/reviews')
  findByArtisan(@Param('id', ParseUUIDPipe) id: string) {
    return this.avisService.trouverParArtisan(id);
  }
}
