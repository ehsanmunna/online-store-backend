import { config } from 'dotenv';
config();

import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Category } from '../../categories/category.entity';
import { Product } from '../../products/product.entity';
import { User } from '../../users/user.entity';
import { Order } from '../../orders/order.entity';
import { OrderItem } from '../../orders/order-item.entity';
import { OrderStatus } from '../../orders/order-status.enum';
import { ensureSchemaExists } from '../ensure-schema';

const SALT_ROUNDS = 10;

const seedDbHost = process.env.DB_HOST ?? 'localhost';
const seedDbPort = Number(process.env.DB_PORT ?? 5432);
const seedDbUsername = process.env.DB_USERNAME ?? 'postgres';
const seedDbPassword = process.env.DB_PASSWORD ?? 'postgres';
const seedDbName = process.env.DB_NAME ?? 'mystore';
const seedDbSchema = process.env.DB_SCHEMA ?? 'shop';

const dataSource = new DataSource({
  type: 'postgres',
  host: seedDbHost,
  port: seedDbPort,
  username: seedDbUsername,
  password: seedDbPassword,
  database: seedDbName,
  schema: seedDbSchema,
  entities: [Category, Product, User, Order, OrderItem],
  synchronize: true
});

function slugify(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function seedCategories(dataSource: DataSource): Promise<Category[]> {
  const categoryRepo = dataSource.getRepository(Category);

  const categoriesData = [
    { name: 'Electronics', description: 'Gadgets and accessories' },
    { name: 'Home & Kitchen', description: 'Everyday essentials for the home' },
    { name: 'Fitness', description: 'Gear for staying active' }
  ];

  const categories: Category[] = [];
  for (const data of categoriesData) {
    let category = await categoryRepo.findOne({ where: { slug: slugify(data.name) } });
    if (!category) {
      category = await categoryRepo.save(
        categoryRepo.create({ name: data.name, slug: slugify(data.name), description: data.description })
      );
    }
    categories.push(category);
  }

  return categories;
}

async function seedProducts(dataSource: DataSource, categories: Category[]): Promise<Product[]> {
  const productRepo = dataSource.getRepository(Product);

  const productsData = [
    {
      name: 'Wireless Earbuds',
      sku: 'ELEC-001',
      price: 39.99,
      compareAtPrice: 59.99,
      stockQuantity: 150,
      category: categories[0],
      description: 'Bluetooth 5.3 earbuds with active noise cancellation.',
      imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800',
      isFeatured: true
    },
    {
      name: 'Smart LED Desk Lamp',
      sku: 'ELEC-002',
      price: 24.99,
      compareAtPrice: null,
      stockQuantity: 80,
      category: categories[0],
      description: 'Touch-control desk lamp with adjustable color temperature.',
      imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800',
      isFeatured: false
    },
    {
      name: 'Ceramic Nonstick Pan Set',
      sku: 'HOME-001',
      price: 49.99,
      compareAtPrice: 69.99,
      stockQuantity: 60,
      category: categories[1],
      description: '3-piece ceramic-coated nonstick cookware set.',
      imageUrl: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=800',
      isFeatured: true
    },
    {
      name: 'Stainless Steel Water Bottle',
      sku: 'HOME-002',
      price: 14.99,
      compareAtPrice: null,
      stockQuantity: 200,
      category: categories[1],
      description: 'Insulated 750ml bottle, keeps drinks cold for 24 hours.',
      imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800',
      isFeatured: false
    },
    {
      name: 'Adjustable Dumbbell Set',
      sku: 'FIT-001',
      price: 89.99,
      compareAtPrice: 119.99,
      stockQuantity: 40,
      category: categories[2],
      description: 'Space-saving adjustable dumbbells, 5-25 lbs per hand.',
      imageUrl: 'https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=800',
      isFeatured: true
    },
    {
      name: 'Yoga Mat with Carry Strap',
      sku: 'FIT-002',
      price: 19.99,
      compareAtPrice: null,
      stockQuantity: 120,
      category: categories[2],
      description: 'Extra-thick non-slip yoga mat, 6mm.',
      imageUrl: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800',
      isFeatured: false
    }
  ];

  const products: Product[] = [];
  for (const data of productsData) {
    let product = await productRepo.findOne({ where: { sku: data.sku } });
    if (!product) {
      product = await productRepo.save(
        productRepo.create({
          name: data.name,
          slug: slugify(data.name),
          sku: data.sku,
          price: data.price,
          compareAtPrice: data.compareAtPrice,
          stockQuantity: data.stockQuantity,
          category: data.category,
          description: data.description,
          imageUrl: data.imageUrl,
          isFeatured: data.isFeatured,
          isActive: true
        })
      );
    }
    products.push(product);
  }

  return products;
}

async function seedUsers(dataSource: DataSource): Promise<User[]> {
  const userRepo = dataSource.getRepository(User);

  const usersData = [
    { email: 'admin@frozen.test', password: 'Admin@12345', firstName: 'Store', lastName: 'Admin' },
    { email: 'customer@frozen.test', password: 'Customer@12345', firstName: 'Jane', lastName: 'Doe' }
  ];

  const users: User[] = [];
  for (const data of usersData) {
    let user = await userRepo.findOne({ where: { email: data.email } });
    if (!user) {
      const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
      user = await userRepo.save(
        userRepo.create({
          email: data.email,
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName
        })
      );
    }
    users.push(user);
  }

  return users;
}

async function seedOrders(dataSource: DataSource, users: User[], products: Product[]): Promise<void> {
  const orderRepo = dataSource.getRepository(Order);
  const customer = users[1];

  const existing = await orderRepo.findOne({ where: { orderNumber: 'ORD-1001' } });
  if (existing) return;

  const lineItems = [
    { product: products[0], quantity: 2 },
    { product: products[3], quantity: 1 }
  ];

  const subTotal = lineItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shippingCost = 5.99;
  const tax = Math.round(subTotal * 0.08 * 100) / 100;
  const totalAmount = Math.round((subTotal + shippingCost + tax) * 100) / 100;

  const order = orderRepo.create({
    orderNumber: 'ORD-1001',
    user: customer,
    status: OrderStatus.Processing,
    shippingFullName: `${customer.firstName} ${customer.lastName}`,
    shippingAddressLine1: '123 Main St',
    shippingAddressLine2: null,
    shippingCity: 'Springfield',
    shippingPostalCode: '62704',
    shippingPhone: '+1-555-0100',
    subTotal,
    shippingCost,
    tax,
    totalAmount,
    items: lineItems.map((item) =>
      dataSource.getRepository(OrderItem).create({
        product: item.product,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price
      })
    )
  });

  await orderRepo.save(order);
}

async function seed() {
  await ensureSchemaExists({
    host: seedDbHost,
    port: seedDbPort,
    username: seedDbUsername,
    password: seedDbPassword,
    database: seedDbName,
    schema: seedDbSchema
  });
  await dataSource.initialize();

  const categories = await seedCategories(dataSource);
  const products = await seedProducts(dataSource, categories);
  const users = await seedUsers(dataSource);
  await seedOrders(dataSource, users, products);

  // eslint-disable-next-line no-console
  console.log(
    `Seeded ${categories.length} categories, ${products.length} products, ${users.length} users, and sample orders.`
  );
  await dataSource.destroy();
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
