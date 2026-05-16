import { IsIn, IsOptional, IsString, Length } from 'class-validator'

export class CreateRiderDto {
  @IsString()
  @Length(1, 50)
  name!: string

  @IsString()
  @Length(1, 20)
  mobile!: string

  @IsOptional()
  @IsString()
  @Length(1, 64)
  userId?: string

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive'

  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string
}
