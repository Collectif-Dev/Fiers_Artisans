import { Controller, Get, Param } from '@nestjs/common';
import { CategorieService } from './categories.service';

@Controller('categories')
export class CategorieController {
  constructor(private readonly categorieService: CategorieService) {}

  @Get()
  trouverToutes() {
    return this.categorieService.trouverToutes();
  }

  @Get(':slug')
  trouverParSlug(@Param('slug') slug: string) {
    return this.categorieService.trouverParSlug(slug);
  }
}
