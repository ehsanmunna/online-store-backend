import { OrderStatus } from '../order-status.enum';

export class OrderItemDto {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export class OrderDto {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  shippingFullName: string;
  shippingAddressLine1: string;
  shippingAddressLine2: string | null;
  shippingCity: string;
  shippingPostalCode: string;
  shippingPhone: string;
  subTotal: number;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  createdAt: string;
  items: OrderItemDto[];
}
