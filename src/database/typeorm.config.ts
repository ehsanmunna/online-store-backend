import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { PasswordResetToken } from '../tokens/password-reset-token.entity';
import { ensureSchemaExists } from './ensure-schema';

export async function buildTypeOrmOptions(configService: ConfigService): Promise<TypeOrmModuleOptions> {
  const host = configService.getOrThrow<string>('DB_HOST');
  const port = configService.get<number>('DB_PORT', 5432);
  const username = configService.getOrThrow<string>('DB_USERNAME');
  const password = configService.getOrThrow<string>('DB_PASSWORD');
  const database = configService.getOrThrow<string>('DB_NAME');
  const schema = configService.get<string>('DB_SCHEMA', 'shop');
  const ssl = configService.get<string>('DB_SSL', 'false') === 'true';

  await ensureSchemaExists({ host, port, username, password, database, schema, ssl });

  return {
    type: 'postgres',
    host,
    port,
    username,
    password,
    database,
    schema,
    ssl: ssl ? { rejectUnauthorized: false } : false,
    entities: [Category, Product, User, Order, OrderItem, Supplier, PasswordResetToken],
    // Scaffold project: schema is kept in sync automatically instead of via migrations.
    // Swap to migrations before running this against real production data.
    synchronize: true,
    logging: false
  };
}
