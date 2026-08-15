import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { OrderCreatedEvent, ORDERS_EXCHANGE, ORDER_CREATED_KEY } from './order-event.types';

const RETRY_DELAY_MS = 5000;

@Injectable()
export class OrderEventPublisher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderEventPublisher.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private shouldRetry = true;
  private exchange = ORDERS_EXCHANGE;

  constructor(private readonly configService: ConfigService) {}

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

        this.connection = connection;
        this.channel = channel;
        this.exchange = exchange;
        this.logger.log(`Connected to RabbitMQ exchange '${exchange}'`);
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

  async publishOrderCreated(event: OrderCreatedEvent): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not available');
    }

    const buffer = Buffer.from(JSON.stringify(event));
    this.channel.publish(this.exchange, ORDER_CREATED_KEY, buffer);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
