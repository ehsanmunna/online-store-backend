export class CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentCategoryId: string | null;
  productCount: number;
}
