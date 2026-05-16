import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator'

export class CreateAddressDto {
  @IsString()
  @MaxLength(50)
  contactName!: string

  @IsString()
  @MaxLength(20)
  mobile!: string

  @IsOptional()
  @IsString()
  @MaxLength(120)
  regionText?: string

  @IsString()
  @MaxLength(255)
  addressDetail!: string

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tag?: string

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}
