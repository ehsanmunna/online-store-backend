import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categoriesRepository: Repository<Category>) {}

  async findAll(): Promise<CategoryDto[]> {
    const categories = await this.categoriesRepository
      .createQueryBuilder('category')
      .loadRelationCountAndMap('category.productCount', 'category.products', 'product', (qb) =>
        qb.andWhere('product."IsActive" = true')
      )
      .orderBy('category.name', 'ASC')
      .getMany();

    return categories.map(toDto);
  }

  async findById(id: string): Promise<CategoryDto> {
    const category = await this.categoriesRepository
      .createQueryBuilder('category')
      .loadRelationCountAndMap('category.productCount', 'category.products', 'product', (qb) =>
        qb.andWhere('product."IsActive" = true')
      )
      .where('category.id = :id', { id })
      .getOne();

    if (!category) {
      throw new NotFoundException(`Category with id '${id}' was not found.`);
    }

    return toDto(category);
  }
}

function toDto(category: Category & { productCount?: number }): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    parentCategoryId: category.parentCategoryId,
    productCount: category.productCount ?? 0
  };
}
