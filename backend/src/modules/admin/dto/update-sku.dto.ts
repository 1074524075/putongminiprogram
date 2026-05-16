import { IsOptional, IsString, Length, Min, IsInt } from 'class-validator'
import { Type } from 'class-transformer'

export class UpdateSkuDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  skuName?: string

  @IsOptional()
  @IsString()
  @Length(1, 32)
  price?: string

  @IsOptional()
  @IsString()
  @Length(1, 32)
  originalPrice?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number

  @IsOptional()
  @IsString()
  @Length(1, 20)
  status?: string
}
