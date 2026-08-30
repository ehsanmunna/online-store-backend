import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { PasswordResetToken } from '../tokens/password-reset-token.entity';
import { Role } from '../roles/role.entity';
import { UserRole } from '../roles/user-role.entity';
import { ensureSchemaExists } from './ensure-schema';

export async function buildTypeOrmOptions(configService: ConfigService): Promise<TypeOrmModuleOptions> {
  const host = configService.getOrThrow<string>('DB_HOST');
  const port = configService.get<number>('DB_PORT', 5432);
  const username = configService.getOrThrow<string>('DB_USERNAME');
  const password = configService.getOrThrow<string>('DB_PASSWORD');
  const database = configService.getOrThrow<string>('DB_NAME');
  const ssl = configService.get<string>('DB_SSL', 'false') === 'true';

  await ensureSchemaExists({ host, port, username, password, database, schema: 'public', ssl });
  await ensureSchemaExists({ host, port, username, password, database, schema: 'shop', ssl });

  const connection = { type: 'postgres' as const, host, port, username, password, database, ssl: ssl ? { rejectUnauthorized: false } : false };

  // Products/Categories/Orders/OrderItems/Users/Roles/UserRoles are owned by
  // store-admin's EF Core migrations (single shared schema - see
  // openspec/specs/database). TypeORM must never auto-sync those tables.
  // PasswordResetToken is store-shop's own, only table in the `shop` schema, so
  // a short-lived DataSource scoped to just it synchronizes it on boot without
  // touching anything EF Core owns.
  const ownedTablesDataSource = new DataSource({
    ...connection,
    entities: [PasswordResetToken],
    synchronize: true,
    logging: false
  });
  await ownedTablesDataSource.initialize();
  await ownedTablesDataSource.destroy();

  return {
    ...connection,
    entities: [Category, Product, User, Order, OrderItem, PasswordResetToken, Role, UserRole],
    synchronize: false,
    logging: false
  };
}
