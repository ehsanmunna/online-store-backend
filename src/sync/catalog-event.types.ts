export interface CategoryEventPayload {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentCategoryId: string | null;
}

export interface ProductEventPayload {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  category: CategoryEventPayload;
}

export interface ProductDeletedEventPayload {
  id: string;
}

export const EXCHANGE = 'frozen.catalog';
export const QUEUE = 'frozen.shop.catalog';

export const PRODUCT_ROUTING_PREFIX = 'product.';
export const CATEGORY_ROUTING_PREFIX = 'category.';
export const BINDING_KEYS = ['product.*', 'category.*'];
