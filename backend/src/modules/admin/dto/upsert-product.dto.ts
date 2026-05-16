import { Type } from 'class-transformer'
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator'

class ProductSkuInputDto {
  @IsOptional()
  @IsString()
  @Length(1, 64)
  id?: string

  @IsString()
  @Length(1, 120)
  skuName!: string

  @IsString()
  @Length(1, 32)
  price!: string

  @IsOptional()
  @IsString()
  @Length(1, 32)
  originalPrice?: string

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock!: number
}

export class UpsertProductDto {
  @IsString()
  @Length(1, 64)
  categoryId!: string

  @IsString()
  @Length(1, 120)
  name!: string

  @IsOptional()
  @IsString()
  @Length(0, 255)
  subtitle?: string

  @IsOptional()
  @IsString()
  @Length(0, 5000)
  description?: string

  @IsOptional()
  @IsString()
  @Length(0, 500)
  coverUrl?: string

  @IsOptional()
  @IsString()
  @Length(0, 20)
  unit?: string

  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder!: number

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductSkuInputDto)
  skus!: ProductSkuInputDto[]
}
