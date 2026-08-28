import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { OrderItem } from './order-item.entity';
import { OrderStatus } from './order-status.enum';
import { DecimalTransformer } from '../common/decimal.transformer';

@Entity('Orders')
export class Order extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'OrderNumber' })
  orderNumber: string;

  @Column({ name: 'UserId', type: 'uuid' })
  userId: string;

  @Column({ name: 'Status', type: 'varchar', length: 50, default: OrderStatus.Pending })
  status: OrderStatus;

  @Column({ name: 'ShippingFullName' })
  shippingFullName: string;

  @Column({ name: 'ShippingAddressLine1' })
  shippingAddressLine1: string;

  @Column({ name: 'ShippingAddressLine2', type: 'varchar', nullable: true })
  shippingAddressLine2: string | null;

  @Column({ name: 'ShippingCity' })
  shippingCity: string;

  @Column({ name: 'ShippingState', type: 'varchar', nullable: true })
  shippingState: string | null;

  @Column({ name: 'ShippingPostalCode' })
  shippingPostalCode: string;

  @Column({ name: 'ShippingCountry', type: 'varchar', nullable: true })
  shippingCountry: string | null;

  @Column({ name: 'ShippingPhone' })
  shippingPhone: string;

  @Column({ name: 'SubTotal', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  subTotal: number;

  @Column({
    name: 'ShippingCost',
    type: 'decimal',
    precision: 18,
    scale: 2,
    default: 0,
    transformer: DecimalTransformer
  })
  shippingCost: number;

  @Column({ name: 'Tax', type: 'decimal', precision: 18, scale: 2, default: 0, transformer: DecimalTransformer })
  tax: number;

  @Column({ name: 'TotalAmount', type: 'decimal', precision: 18, scale: 2, transformer: DecimalTransformer })
  totalAmount: number;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];
}
