import { IsOptional, IsString, Length } from 'class-validator'

export class UploadImageDto {
  @IsOptional()
  @IsString()
  @Length(0, 50)
  folder?: string
}
