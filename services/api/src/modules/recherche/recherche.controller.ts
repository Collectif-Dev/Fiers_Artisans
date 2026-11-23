import { Controller, Get, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RechercheService } from './recherche.service';
import { RechercherArtisansDto } from './dto/rechercher-artisans.dto';

@Controller('search')
export class RechercheController {
  constructor(private readonly rechercheService: RechercheService) {}

  @Get('artisans')
  @Throttle({ default: { limit: 40, ttl: 60 * 1000 } })
  rechercherArtisans(@Query() dto: RechercherArtisansDto) {
    return this.rechercheService.rechercherArtisans(dto);
  }
}
