import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Categorie } from './entities/categorie.entity';
import { SousCategorie } from './entities/sous-categorie.entity';
import { seedCategories } from '../../database/seeds/categories.seed';

@Injectable()
export class ServiceCategories implements OnModuleInit {
  private readonly logger = new Logger(ServiceCategories.name);
  private promesseInitialisation: Promise<void> | null = null;

  constructor(
    @InjectRepository(Categorie)
    private readonly categorieRepository: Repository<Categorie>,
    @InjectRepository(SousCategorie)
    private readonly sousCategorieRepository: Repository<SousCategorie>,
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.garantirTaxonomieParDefaut();
  }

  private async garantirTaxonomieParDefaut(): Promise<void> {
    if (this.promesseInitialisation) {
      await this.promesseInitialisation;
      return;
    }

    this.promesseInitialisation = (async () => {
      const nombreCategoriesActives = await this.categorieRepository.count({
        where: { is_active: true },
      });

      if (nombreCategoriesActives > 0) {
        return;
      }

      this.logger.warn(
        'Aucune catégorie active. Initialisation de la taxonomie par défaut…',
      );
      await seedCategories(this.dataSource);
      this.logger.log('Taxonomie par défaut initialisée.');
    })().finally(() => {
      this.promesseInitialisation = null;
    });

    await this.promesseInitialisation;
  }

  async trouverToutes(): Promise<Categorie[]> {
    await this.garantirTaxonomieParDefaut();

    return this.categorieRepository.find({
      where: { is_active: true },
      relations: ['subcategories'],
      order: { display_order: 'ASC' },
    });
  }

  async trouverParSlug(slug: string): Promise<Categorie | null> {
    await this.garantirTaxonomieParDefaut();

    return this.categorieRepository.findOne({
      where: { slug, is_active: true },
      relations: ['subcategories'],
    });
  }
}
