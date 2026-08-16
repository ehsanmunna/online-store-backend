import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as amqp from 'amqplib';
import { Category } from '../categories/category.entity';
import { Product } from '../products/product.entity';
import {
  BINDING_KEYS,
  CategoryEventPayload,
  EXCHANGE,
  ProductDeletedEventPayload,
  ProductEventPayload,
  QUEUE
} from './catalog-event.types';

const RETRY_DELAY_MS = 5000;

@Injectable()
export class CatalogSyncConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CatalogSyncConsumer.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private shouldRetry = true;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Product) private readonly productsRepository: Repository<Product>,
    @InjectRepository(Category) private readonly categoriesRepository: Repository<Category>
  ) {}

  async onModuleInit(): Promise<void> {
    this.connect();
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
        await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
        await channel.assertQueue(QUEUE, { durable: true });
        for (const bindingKey of BINDING_KEYS) {
          await channel.bindQueue(QUEUE, EXCHANGE, bindingKey);
        }
        await channel.consume(QUEUE, (message) => this.handleMessage(message), { noAck: false });

        this.connection = connection;
        this.channel = channel;
        this.logger.log(`Listening on RabbitMQ queue '${QUEUE}' bound to '${BINDING_KEYS.join(', ')}'`);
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
      const routingKey = message.fields.routingKey;
      const payload = JSON.parse(message.content.toString());

      if (routingKey === 'product.created' || routingKey === 'product.updated') {
        await this.upsertProduct(payload as ProductEventPayload);
      } else if (routingKey === 'product.deleted') {
        await this.deleteProduct(payload as ProductDeletedEventPayload);
      } else if (routingKey === 'category.created' || routingKey === 'category.updated') {
        await this.upsertCategory(payload as CategoryEventPayload);
      } else {
        this.logger.warn(`Ignoring message with unknown routing key '${routingKey}'`);
      }

      this.channel?.ack(message);
    } catch (err) {
      this.logger.error(`Failed to process catalog event '${message.fields.routingKey}'`, (err as Error)?.stack);
      this.channel?.nack(message, false, false);
    }
  }

  private async upsertCategory(payload: CategoryEventPayload): Promise<Category> {
    let category = await this.categoriesRepository.findOne({ where: { id: payload.id } });
    if (!category) {
      category = this.categoriesRepository.create({
        id: payload.id,
        name: payload.name,
        slug: payload.slug,
        description: payload.description
      });
    } else {
      category.name = payload.name;
      category.slug = payload.slug;
      category.description = payload.description;
    }
    category.parentCategory = null;
    if (payload.parentCategoryId) {
      const parent = await this.categoriesRepository.findOne({ where: { id: payload.parentCategoryId } });
      if (parent) category.parentCategory = parent;
    }

    return this.categoriesRepository.save(category);
  }

  private async upsertProduct(payload: ProductEventPayload): Promise<void> {
    const category = await this.upsertCategory(payload.category);

    let product = await this.productsRepository.findOne({ where: { id: payload.id }, relations: ['category'] });
    if (!product) {
      product = this.productsRepository.create({ id: payload.id });
    }

    product.name = payload.name;
    product.slug = payload.slug;
    product.description = payload.description;
    product.sku = payload.sku;
    product.price = payload.price;
    product.compareAtPrice = payload.compareAtPrice;
    product.stockQuantity = payload.stockQuantity;
    product.imageUrl = payload.imageUrl;
    product.isActive = payload.isActive;
    product.isFeatured = payload.isFeatured;
    product.category = category;

    await this.productsRepository.save(product);
  }

  private async deleteProduct(payload: ProductDeletedEventPayload): Promise<void> {
    const product = await this.productsRepository.findOne({ where: { id: payload.id } });
    if (product) {
      await this.productsRepository.remove(product);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
