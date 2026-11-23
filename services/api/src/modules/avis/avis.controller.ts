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
import { AvisService } from './avis.service';
import { CreerAvisDto } from './dto/creer-avis.dto';
import { RepondreAvisDto } from './dto/repondre-avis.dto';
import { CurrentUser, Roles } from '../../common/decorators';
import { RolesGuard, PhoneVerifiedGuard } from '../../common/guards';

@Controller('reviews')
@UseGuards(AuthGuard('jwt'), PhoneVerifiedGuard)
export class AvisController {
  constructor(private readonly avisService: AvisService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  create(@CurrentUser('id') userId: string, @Body() dto: CreerAvisDto) {
    return this.avisService.create(userId, dto);
  }

  @Put(':reviewId/reply')
  @UseGuards(RolesGuard)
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
export class AvisArtisanController {
  constructor(private readonly avisService: AvisService) {}

  @Get(':id/reviews')
  findByArtisan(@Param('id', ParseUUIDPipe) id: string) {
    return this.avisService.trouverParArtisan(id);
  }
}
