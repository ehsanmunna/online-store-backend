import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Order } from './order.entity';
import { Product } from '../products/product.entity';
import { DecimalTransformer } from '../common/decimal.transformer';

@Entity('OrderItems')
export class OrderItem extends BaseEntity {
  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'OrderId' })
  order: Order;

  @RelationId((item: OrderItem) => item.order)
  orderId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ProductId' })
  product: Product;

  @RelationId((item: OrderItem) => item.product)
  productId: string;

  @Column({ name: 'ProductName' })
  productName: string;

  @Column({ name: 'Quantity', type: 'int' })
  quantity: number;

  @Column({ name: 'UnitPrice', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  unitPrice: number;
}
