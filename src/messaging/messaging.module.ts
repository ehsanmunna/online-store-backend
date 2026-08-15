import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/order.entity';
import { OrderEventPublisher } from './order-event.publisher';
import { OrderStatusSyncConsumer } from './order-status-sync.consumer';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  providers: [OrderEventPublisher, OrderStatusSyncConsumer],
  exports: [OrderEventPublisher]
})
export class MessagingModule {}
