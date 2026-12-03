import { Controller, Get, Param } from '@nestjs/common';
import { ServiceCategories } from './categories.service';

@Controller('categories')
export class ControleurCategories {
  constructor(private readonly categorieService: ServiceCategories) {}

  @Get()
  trouverToutes() {
    return this.categorieService.trouverToutes();
  }

  @Get(':slug')
  trouverParSlug(@Param('slug') slug: string) {
    return this.categorieService.trouverParSlug(slug);
  }
}
