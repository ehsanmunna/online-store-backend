import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from '../users/user.entity';
import { OrderItem } from './order-item.entity';
import { OrderStatus } from './order-status.enum';
import { DecimalTransformer } from '../common/decimal.transformer';

@Entity('orders')
export class Order extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'order_number' })
  orderNumber: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @RelationId((order: Order) => order.user)
  userId: string;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.Pending })
  status: OrderStatus;

  @Column({ name: 'shipping_full_name' })
  shippingFullName: string;

  @Column({ name: 'shipping_address_line1' })
  shippingAddressLine1: string;

  @Column({ name: 'shipping_address_line2', type: 'varchar', nullable: true })
  shippingAddressLine2: string | null;

  @Column({ name: 'shipping_city' })
  shippingCity: string;

  @Column({ name: 'shipping_postal_code' })
  shippingPostalCode: string;

  @Column({ name: 'shipping_phone' })
  shippingPhone: string;

  @Column({ name: 'sub_total', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  subTotal: number;

  @Column({
    name: 'shipping_cost',
    type: 'decimal',
    precision: 18,
    scale: 2,
    default: 0,
    transformer: DecimalTransformer
  })
  shippingCost: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0, transformer: DecimalTransformer })
  tax: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  totalAmount: number;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];
}
