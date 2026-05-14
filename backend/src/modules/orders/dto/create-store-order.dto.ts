import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator'

class CreateStoreOrderItemDto {
  @IsString()
  @Length(1, 64)
  productId!: string

  @IsOptional()
  @IsString()
  @Length(1, 64)
  skuId?: string

  @IsString()
  @Length(1, 120)
  productName!: string

  @IsOptional()
  @IsString()
  @Length(0, 120)
  skuName!: string

  @IsString()
  @Length(1, 32)
  unitPrice!: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number
}

export class CreateStoreOrderDto {
  @IsOptional()
  @IsString()
  @Length(1, 64)
  userId?: string

  @IsString()
  @Length(1, 64)
  addressId!: string

  @IsOptional()
  @IsString()
  @Length(0, 300)
  remark?: string

  @IsOptional()
  @IsBoolean()
  submitAsPaid?: boolean

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateStoreOrderItemDto)
  items!: CreateStoreOrderItemDto[]
}
