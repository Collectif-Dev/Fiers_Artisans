import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PortfolioService } from './portfolio.service';
import {
  PortfolioController,
  ArtisanPortfolioController,
} from './portfolio.controller';
import { PortfolioItem } from './entities/portfolio-item.entity';
import { ArtisanProfile } from '../users/entities/artisan-profile.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PortfolioItem, ArtisanProfile, User])],
  controllers: [PortfolioController, ArtisanPortfolioController],
  providers: [PortfolioService],
})
export class PortfolioModule {}
