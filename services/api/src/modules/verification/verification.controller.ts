import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ServiceVerification } from './verification.service';
import { SoumettreDocumentDto } from './dto/submit-document.dto';
import { CurrentUser, Roles } from '../../common/decorators';
import { GardeRoles, GardeTelephoneVerifie } from '../../common/guards';

@Controller('verification')
@UseGuards(AuthGuard('jwt'), GardeTelephoneVerifie)
export class ControleurVerification {
  constructor(private readonly verificationService: ServiceVerification) {}

  @Post('submit')
  @UseGuards(GardeRoles)
  @Roles('ARTISAN')
  submitDocument(
    @CurrentUser('id') userId: string,
    @Body() dto: SoumettreDocumentDto,
  ) {
    return this.verificationService.submitDocument(userId, dto);
  }

  @Get('status')
  getMyVerificationStatus(@CurrentUser('id') userId: string) {
    return this.verificationService.getVerificationStatus(userId);
  }
}
