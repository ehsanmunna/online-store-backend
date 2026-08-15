export interface OrderEventAddress {
  fullName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postalCode: string;
  phone: string;
}

export interface OrderEventItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderCreatedEvent {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: OrderEventAddress;
  items: OrderEventItem[];
  totalAmount: number;
  createdAt: string;
}

export interface OrderStatusUpdatedEvent {
  orderNumber: string;
  status: string;
}

export const ORDERS_EXCHANGE = 'frozen.orders';
export const ORDERS_QUEUE = 'frozen.admin.orders';
export const SHOP_ORDERS_QUEUE = 'frozen.shop.orders';
export const ORDER_CREATED_KEY = 'order.created';
export const ORDER_STATUS_UPDATED_KEY = 'order.status.updated';
