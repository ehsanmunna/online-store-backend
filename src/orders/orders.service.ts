import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { OrderStatus } from './order-status.enum';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { OrderDto, OrderItemDto } from './dto/order.dto';
import { PagedResultDto } from '../common/dto/paged-result.dto';
import { OrderEventPublisher } from '../messaging/order-event.publisher';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order) private readonly ordersRepository: Repository<Order>,
    private readonly dataSource: DataSource,
    private readonly orderEventPublisher: OrderEventPublisher
  ) {}

  async findAll(userId: string, query: QueryOrdersDto): Promise<PagedResultDto<OrderDto>> {
    // Deliberately two queries: paginating with a joined one-to-many (items) in a single
    // query applies LIMIT/OFFSET to the flattened joined rows, not to distinct orders, and
    // silently drops/duplicates rows. Page over bare orders first, then hydrate with items.
    const qb = this.ordersRepository.createQueryBuilder('order').where('order.user_id = :userId', { userId });

    if (query.status) {
      qb.andWhere('order.status = :status', { status: query.status });
    }

    if (query.search) {
      qb.andWhere('order.order_number ILIKE :search', { search: `%${query.search}%` });
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    qb.orderBy('order.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [pagedOrders, totalCount] = await qb.getManyAndCount();

    if (pagedOrders.length === 0) {
      return PagedResultDto.create([], page, pageSize, totalCount);
    }

    const orders = await this.ordersRepository.find({
      where: { id: In(pagedOrders.map((o) => o.id)) },
      relations: ['items'],
      order: { createdAt: 'DESC' }
    });

    return PagedResultDto.create(orders.map(toDto), page, pageSize, totalCount);
  }

  async findById(userId: string, id: string): Promise<OrderDto> {
    const order = await this.ordersRepository.findOne({
      where: { id, user: { id: userId } },
      relations: ['items']
    });

    if (!order) {
      throw new NotFoundException(`Order with id '${id}' was not found.`);
    }

    return toDto(order);
  }

  async create(
    userId: string,
    dto: CreateOrderDto,
    userInfo: { email: string; firstName: string; lastName: string }
  ): Promise<OrderDto> {
    const result = await this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const orderRepo = manager.getRepository(Order);

      const order = new Order();
      order.orderNumber = generateOrderNumber();
      order.user = { id: userId } as User;
      order.status = OrderStatus.Pending;
      order.shippingFullName = dto.shippingFullName;
      order.shippingAddressLine1 = dto.shippingAddressLine1;
      order.shippingAddressLine2 = dto.shippingAddressLine2 ?? null;
      order.shippingCity = dto.shippingCity;
      order.shippingPostalCode = dto.shippingPostalCode;
      order.shippingPhone = dto.shippingPhone;
      order.items = [];

      let subTotal = 0;

      for (const itemDto of dto.items) {
        const product = await productRepo
          .createQueryBuilder('product')
          .setLock('pessimistic_write')
          .where('product.id = :id', { id: itemDto.productId })
          .getOne();

        if (!product) {
          throw new NotFoundException(`Product with id '${itemDto.productId}' was not found.`);
        }

        if (product.stockQuantity < itemDto.quantity) {
          throw new BadRequestException(`Insufficient stock for product '${product.name}'.`);
        }

        product.stockQuantity -= itemDto.quantity;
        await productRepo.save(product);

        subTotal += product.price * itemDto.quantity;

        const item = new OrderItem();
        item.product = product;
        item.productId = product.id;
        item.productName = product.name;
        item.quantity = itemDto.quantity;
        item.unitPrice = product.price;
        order.items.push(item);
      }

      order.subTotal = subTotal;
      order.shippingCost = 0;
      order.tax = 0;
      order.totalAmount = subTotal;

      const saved = await orderRepo.save(order);
      saved.userId = userId;
      return toDto(saved);
    });

    try {
      await this.orderEventPublisher.publishOrderCreated({
        orderNumber: result.orderNumber,
        customerName: `${userInfo.firstName} ${userInfo.lastName}`,
        customerEmail: userInfo.email,
        shippingAddress: {
          fullName: dto.shippingFullName,
          addressLine1: dto.shippingAddressLine1,
          addressLine2: dto.shippingAddressLine2 ?? null,
          city: dto.shippingCity,
          postalCode: dto.shippingPostalCode,
          phone: dto.shippingPhone
        },
        items: result.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice
        })),
        totalAmount: result.totalAmount,
        createdAt: result.createdAt
      });
      this.logger.log(`Published order.created event for order ${result.orderNumber}`);
    } catch (err) {
      this.logger.error(`Failed to publish order.created event for ${result.orderNumber}`, (err as Error)?.stack);
    }

    return result;
  }
}

function generateOrderNumber(): string {
  const date = new Date();
  const datePart = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(
    date.getUTCDate()
  ).padStart(2, '0')}`;
  const randomPart = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

function toDto(order: Order): OrderDto {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    shippingFullName: order.shippingFullName,
    shippingAddressLine1: order.shippingAddressLine1,
    shippingAddressLine2: order.shippingAddressLine2,
    shippingCity: order.shippingCity,
    shippingPostalCode: order.shippingPostalCode,
    shippingPhone: order.shippingPhone,
    subTotal: order.subTotal,
    shippingCost: order.shippingCost,
    tax: order.tax,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt.toISOString(),
    items: (order.items ?? []).map(toItemDto)
  };
}

function toItemDto(item: OrderItem): OrderItemDto {
  return {
    productId: item.productId,
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: item.quantity * item.unitPrice
  };
}
