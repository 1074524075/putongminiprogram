import { IsOptional, IsString, Length } from 'class-validator'

export class CreateServiceOrderDto {
  @IsString()
  @Length(1, 30)
  serviceTypeCode!: string

  @IsString()
  @Length(1, 255)
  community!: string

  @IsOptional()
  @IsString()
  @Length(0, 120)
  building?: string

  @IsOptional()
  @IsString()
  @Length(0, 255)
  pickupPoint?: string

  @IsOptional()
  @IsString()
  @Length(0, 100)
  pickupCode?: string

  @IsOptional()
  @IsString()
  @Length(0, 255)
  dropoffHint?: string

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  orderInfo?: string

  @IsOptional()
  @IsString()
  @Length(0, 255)
  trashType?: string

  @IsOptional()
  @IsString()
  @Length(0, 120)
  timeSlot?: string

  @IsString()
  @Length(1, 20)
  contactPhone!: string

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  remark?: string
}
