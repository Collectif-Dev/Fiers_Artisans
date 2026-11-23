import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceCategories } from './categories.service';
import { ControleurCategories } from './categories.controller';
import { Categorie } from './entities/categorie.entity';
import { SousCategorie } from './entities/sous-categorie.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Categorie, SousCategorie])],
  controllers: [ControleurCategories],
  providers: [ServiceCategories],
  exports: [ServiceCategories],
})
export class ModuleCategories {}
