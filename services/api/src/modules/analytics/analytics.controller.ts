import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsObject, IsOptional, IsString } from 'class-validator';
import { ServiceStatistiques } from './analytics.service';
import type { AuthenticatedRequest } from '../../common/types/http.types';

class EvenementJournalDto {
  @IsString()
  action: string;

  @IsOptional()
  @IsString()
  targetId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

@Controller('analytics')
@UseGuards(AuthGuard('jwt'))
export class ControleurStatistiques {
  constructor(private readonly analyticsService: ServiceStatistiques) {}

  @Post('log')
  async logEvent(
    @Body() dto: EvenementJournalDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userAgent = req.headers['user-agent'];
    await this.analyticsService.journaliserActivite({
      actorId: req.user.id,
      action: dto.action,
      targetId: dto.targetId,
      metadata: dto.metadata,
      ipAddress: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
    });
    return { logged: true };
  }
}
