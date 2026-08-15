import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { ProductDto } from './dto/product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { PagedResultDto } from '../common/dto/paged-result.dto';

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly productsRepository: Repository<Product>) {}

  async findAll(query: QueryProductsDto): Promise<PagedResultDto<ProductDto>> {
    const qb = this.productsRepository.createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.supplier', 'supplier');

    if (query.categoryId) {
      qb.andWhere('product.category_id = :categoryId', { categoryId: query.categoryId });
    }

    if (query.isActive !== undefined) {
      qb.andWhere('product.is_active = :isActive', { isActive: query.isActive === 'true' });
    }

    if (query.search) {
      // Name matches by substring, sku by prefix only (sku is a structured code, not free
      // text - substring matching there is mostly noise). No pg_trgm/GIN index on either
      // column yet: catalog is small enough for a sequential scan to be fine. Revisit (see
      // openspec/changes/harden-product-search/design.md) once products approaches ~5k-10k
      // rows or search latency becomes measurable.
      const namePattern = `%${query.search}%`;
      const prefixPattern = `${query.search}%`;

      qb.andWhere('(product.name ILIKE :namePattern OR product.sku ILIKE :prefixPattern)', {
        namePattern,
        prefixPattern
      }).addSelect(
        'CASE WHEN product.name ILIKE :prefixPattern OR product.sku ILIKE :prefixPattern THEN 0 ELSE 1 END',
        'search_rank'
      );
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    if (query.search) {
      qb.orderBy('search_rank', 'ASC').addOrderBy('product.createdAt', 'DESC');
    } else {
      qb.orderBy('product.createdAt', 'DESC');
    }

    qb.skip((page - 1) * pageSize).take(pageSize);

    const [products, totalCount] = await qb.getManyAndCount();

    return PagedResultDto.create(products.map(toDto), page, pageSize, totalCount);
  }

  async findById(id: string): Promise<ProductDto> {
    const product = await this.productsRepository.findOne({ where: { id }, relations: ['category', 'supplier'] });

    if (!product) {
      throw new NotFoundException(`Product with id '${id}' was not found.`);
    }

    return toDto(product);
  }
}

function toDto(product: Product): ProductDto {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    sku: product.sku,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    stockQuantity: product.stockQuantity,
    imageUrl: product.imageUrl,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    categoryId: product.categoryId,
    categoryName: product.category?.name ?? '',
    supplier: product.supplier ? { id: product.supplier.id, name: product.supplier.name } : null,
    createdAt: product.createdAt.toISOString()
  };
}
