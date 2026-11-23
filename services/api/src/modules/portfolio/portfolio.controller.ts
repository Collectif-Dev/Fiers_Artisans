import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { ServicePortfolio } from './portfolio.service';
import { CurrentUser, Roles } from '../../common/decorators';
import { GardeRoles, GardeTelephoneVerifie } from '../../common/guards';

@Controller('portfolio')
@UseGuards(AuthGuard('jwt'), GardeTelephoneVerifie, GardeRoles)
@Roles('ARTISAN')
export class ControleurPortfolio {
  constructor(private readonly servicePortfolio: ServicePortfolio) {}

  private getRequestBaseUrl(req: Request): string {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const forwardedHost = req.headers['x-forwarded-host'];
    const protocol =
      (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto) ||
      req.protocol ||
      'http';
    const host =
      (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
      req.get('host') ||
      'localhost:3000';
    return `${protocol}://${host}`;
  }

  @Get()
  findMyItems(@CurrentUser('id') userId: string, @Req() req: Request) {
    return this.servicePortfolio.findMyItems(
      userId,
      this.getRequestBaseUrl(req),
    );
  }

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: Record<string, unknown>,
    @Req() req: Request,
  ) {
    return this.servicePortfolio.create(
      userId,
      dto,
      this.getRequestBaseUrl(req),
    );
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: Record<string, unknown>,
    @Req() req: Request,
  ) {
    return this.servicePortfolio.update(
      userId,
      id,
      dto,
      this.getRequestBaseUrl(req),
    );
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.servicePortfolio.remove(userId, id);
  }
}

@Controller('artisan')
export class ControleurPortfolioArtisan {
  constructor(private readonly servicePortfolio: ServicePortfolio) {}

  private getRequestBaseUrl(req: Request): string {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const forwardedHost = req.headers['x-forwarded-host'];
    const protocol =
      (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto) ||
      req.protocol ||
      'http';
    const host =
      (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
      req.get('host') ||
      'localhost:3000';
    return `${protocol}://${host}`;
  }

  @Get(':id/portfolio')
  findByArtisan(@Param('id') id: string, @Req() req: Request) {
    return this.servicePortfolio.findByArtisan(id, this.getRequestBaseUrl(req));
  }
}
