export class ProductDto {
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
  categoryId: string;
  categoryName: string;
  supplier: { id: string; name: string } | null;
  createdAt: string;
}
