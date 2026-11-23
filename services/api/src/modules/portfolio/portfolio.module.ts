import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServicePortfolio } from './portfolio.service';
import {
  ControleurPortfolio,
  ControleurPortfolioArtisan,
} from './portfolio.controller';
import { ElementPortfolio } from './entities/element-portfolio.entity';
import { ProfilArtisan } from '../users/entities/artisan-profile.entity';
import { Utilisateur } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ElementPortfolio, ProfilArtisan, Utilisateur]),
  ],
  controllers: [ControleurPortfolio, ControleurPortfolioArtisan],
  providers: [ServicePortfolio],
})
export class ModulePortfolio {}
