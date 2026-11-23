import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServicePortfolio } from './portfolio.service';
import {
  ControleurPortfolio,
  ControleurPortfolioArtisan,
} from './portfolio.controller';
import { ElementPortfolio } from './entities/element-portfolio.entity';
import { ArtisanProfile } from '../users/entities/artisan-profile.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ElementPortfolio, ArtisanProfile, User])],
  controllers: [ControleurPortfolio, ControleurPortfolioArtisan],
  providers: [ServicePortfolio],
})
export class ModulePortfolio {}
