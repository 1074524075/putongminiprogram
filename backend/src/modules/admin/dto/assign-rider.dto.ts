import { IsOptional, IsString, Length } from 'class-validator'

export class AssignRiderDto {
  @IsOptional()
  @IsString()
  @Length(1, 64)
  riderId?: string
}
