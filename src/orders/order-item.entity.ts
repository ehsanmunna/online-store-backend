import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Order } from './order.entity';
import { Product } from '../products/product.entity';
import { DecimalTransformer } from '../common/decimal.transformer';

@Entity('order_items')
export class OrderItem extends BaseEntity {
  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @RelationId((item: OrderItem) => item.order)
  orderId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @RelationId((item: OrderItem) => item.product)
  productId: string;

  @Column({ name: 'product_name' })
  productName: string;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'unit_price', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  unitPrice: number;
}
