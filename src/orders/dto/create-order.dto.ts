import { Type } from 'class-transformer';
import { ArrayMinSize, IsInt, IsOptional, IsString, IsUUID, Min, MinLength, ValidateNested } from 'class-validator';

export class CreateOrderItemDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(1)
  shippingFullName: string;

  @IsString()
  @MinLength(1)
  shippingAddressLine1: string;

  @IsOptional()
  @IsString()
  shippingAddressLine2?: string;

  @IsString()
  @MinLength(1)
  shippingCity: string;

  @IsString()
  @MinLength(1)
  shippingPostalCode: string;

  @IsString()
  @MinLength(1)
  shippingPhone: string;

  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  @ArrayMinSize(1)
  items: CreateOrderItemDto[];
}
