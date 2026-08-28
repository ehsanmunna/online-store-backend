import { Column, Entity, Index, JoinColumn, ManyToOne, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Category } from '../categories/category.entity';
import { DecimalTransformer } from '../common/decimal.transformer';

@Entity('Products')
export class Product extends BaseEntity {
  @Column({ name: 'Name' })
  name: string;

  @Index({ unique: true })
  @Column({ name: 'Slug' })
  slug: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description: string | null;

  @Index({ unique: true })
  @Column({ name: 'Sku' })
  sku: string;

  @Column({ name: 'Price', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  price: number;

  @Column({
    name: 'CompareAtPrice',
    type: 'decimal',
    precision: 18,
    scale: 2,
    nullable: true,
    transformer: DecimalTransformer
  })
  compareAtPrice: number | null;

  @Column({ name: 'StockQuantity', type: 'int', default: 0 })
  stockQuantity: number;

  @Column({ name: 'ImageUrl', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ name: 'IsActive', default: true })
  isActive: boolean;

  @Column({ name: 'IsFeatured', default: false })
  isFeatured: boolean;

  @ManyToOne(() => Category, (category) => category.products, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'CategoryId' })
  category: Category;

  @RelationId((product: Product) => product.category)
  categoryId: string;
}
