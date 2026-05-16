import { Type } from 'class-transformer'
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator'

export class CompleteRefundDto {
  @IsOptional()
  @IsString()
  @Length(0, 255)
  reason?: string

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  restock?: boolean
}
