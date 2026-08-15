import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as amqp from 'amqplib';
import { Order } from '../orders/order.entity';
import { OrderStatus } from '../orders/order-status.enum';
import {
  OrderStatusUpdatedEvent,
  ORDERS_EXCHANGE,
  SHOP_ORDERS_QUEUE,
  ORDER_STATUS_UPDATED_KEY
} from './order-event.types';

const RETRY_DELAY_MS = 5000;

@Injectable()
export class OrderStatusSyncConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderStatusSyncConsumer.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private shouldRetry = true;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Order) private readonly ordersRepository: Repository<Order>
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    this.shouldRetry = false;
    try {
      await this.channel?.close();
    } catch {
      // ignore shutdown errors
    }
    try {
      await this.connection?.close();
    } catch {
      // ignore shutdown errors
    }
  }

  private async connect(): Promise<void> {
    while (this.shouldRetry) {
      try {
        const url = this.configService.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672');
        const exchange = this.configService.get<string>('RABBITMQ_ORDERS_EXCHANGE', ORDERS_EXCHANGE);
        const queue = this.configService.get<string>('RABBITMQ_ORDERS_QUEUE', SHOP_ORDERS_QUEUE);
        const connection = await amqp.connect(url);
        connection.on('error', (err) => this.logger.error('RabbitMQ connection error', err.stack));
        connection.on('close', () => {
          this.logger.warn('RabbitMQ connection closed');
          this.connection = null;
          this.channel = null;
          if (this.shouldRetry) {
            setTimeout(() => this.connect(), RETRY_DELAY_MS);
          }
        });

        const channel = await connection.createChannel();
        await channel.assertExchange(exchange, 'topic', { durable: true });
        await channel.assertQueue(queue, { durable: true });
        await channel.bindQueue(queue, exchange, ORDER_STATUS_UPDATED_KEY);
        await channel.consume(queue, (message) => this.handleMessage(message), { noAck: false });

        this.connection = connection;
        this.channel = channel;
        this.logger.log(`OrderStatusSyncConsumer listening on queue '${queue}' bound to '${ORDER_STATUS_UPDATED_KEY}'`);
        return;
      } catch (err) {
        this.logger.error(
          `Failed to connect to RabbitMQ, retrying in ${RETRY_DELAY_MS}ms`,
          (err as Error)?.stack
        );
        await this.delay(RETRY_DELAY_MS);
      }
    }
  }

  private async handleMessage(message: amqp.ConsumeMessage | null): Promise<void> {
    if (!message) return;

    try {
      const payload = JSON.parse(message.content.toString()) as OrderStatusUpdatedEvent;
      await this.handleOrderStatusUpdated(payload);
      this.channel?.ack(message);
    } catch (err) {
      this.logger.error(`Failed to process order.status.updated event`, (err as Error)?.stack);
      this.channel?.nack(message, false, true);
    }
  }

  private async handleOrderStatusUpdated(payload: OrderStatusUpdatedEvent): Promise<void> {
    const order = await this.ordersRepository.findOne({
      where: { orderNumber: payload.orderNumber }
    });

    if (!order) {
      this.logger.warn(`Order '${payload.orderNumber}' not found in shop, skipping status update`);
      return;
    }

    const status = payload.status as OrderStatus;
    if (order.status !== status) {
      order.status = status;
      await this.ordersRepository.save(order);
      this.logger.log(`Updated order '${payload.orderNumber}' status to '${payload.status}'`);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
