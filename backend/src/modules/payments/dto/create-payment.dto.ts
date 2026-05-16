import { IsIn, IsString, Length } from 'class-validator'

export class CreatePaymentDto {
  @IsIn(['store_order', 'service_order'])
  bizType!: 'store_order' | 'service_order'

  @IsString()
  @Length(1, 64)
  bizOrderId!: string
}
