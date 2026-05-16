import { IsOptional, IsString, Length } from 'class-validator'

export class ApplyRefundDto {
  @IsOptional()
  @IsString()
  @Length(0, 255)
  reason?: string
}
