import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategorieService } from './categories.service';
import { CategorieController } from './categories.controller';
import { Categorie } from './entities/categorie.entity';
import { SousCategorie } from './entities/sous-categorie.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Categorie, SousCategorie])],
  controllers: [CategorieController],
  providers: [CategorieService],
  exports: [CategorieService],
})
export class CategorieModule {}
