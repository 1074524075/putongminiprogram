import { IsIn } from 'class-validator'

export class UpdateProductStatusDto {
  @IsIn(['draft', 'on_sale', 'off_sale'])
  status!: 'draft' | 'on_sale' | 'off_sale'
}
