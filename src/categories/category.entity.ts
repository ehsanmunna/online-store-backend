import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Product } from '../products/product.entity';

@Entity('Categories')
export class Category extends BaseEntity {
  @Column({ name: 'Name' })
  name: string;

  @Index({ unique: true })
  @Column({ name: 'Slug' })
  slug: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description: string | null;

  @ManyToOne(() => Category, (category) => category.subCategories, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ParentCategoryId' })
  parentCategory: Category | null;

  @RelationId((category: Category) => category.parentCategory)
  parentCategoryId: string | null;

  @OneToMany(() => Category, (category) => category.parentCategory)
  subCategories: Category[];

  @OneToMany(() => Product, (product) => product.category)
  products: Product[];
}
