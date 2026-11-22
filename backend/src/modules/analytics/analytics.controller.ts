import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsObject, IsOptional, IsString } from 'class-validator';
import { AnalyticsService } from './analytics.service';
import type { AuthenticatedRequest } from '../../common/types/http.types';

class LogEventDto {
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
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Post('log')
  async logEvent(@Body() dto: LogEventDto, @Req() req: AuthenticatedRequest) {
    const userAgent = req.headers['user-agent'];
    await this.analyticsService.logActivity({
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
