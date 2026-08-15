import { Column, Entity, Index, JoinColumn, ManyToOne, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Category } from '../categories/category.entity';
import { DecimalTransformer } from '../common/decimal.transformer';
import { Supplier } from '../suppliers/supplier.entity';

@Entity('products')
export class Product extends BaseEntity {
  @Column()
  name: string;

  @Index({ unique: true })
  @Column()
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Index({ unique: true })
  @Column()
  sku: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  price: number;

  @Column({
    name: 'compare_at_price',
    type: 'decimal',
    precision: 18,
    scale: 2,
    nullable: true,
    transformer: DecimalTransformer
  })
  compareAtPrice: number | null;

  @Column({ name: 'stock_quantity', type: 'int', default: 0 })
  stockQuantity: number;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'is_featured', default: false })
  isFeatured: boolean;

  @ManyToOne(() => Category, (category) => category.products, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @RelationId((product: Product) => product.category)
  categoryId: string;

  @ManyToOne(() => Supplier, supplier => supplier.products, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier;

  @RelationId((product: Product) => product.supplier)
  supplierId: string;
}
