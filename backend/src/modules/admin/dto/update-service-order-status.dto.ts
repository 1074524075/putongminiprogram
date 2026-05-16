import { IsIn } from 'class-validator'

export class UpdateServiceOrderStatusDto {
  @IsIn(['accepted', 'processing', 'completed', 'cancelled'])
  nextStatus!: 'accepted' | 'processing' | 'completed' | 'cancelled'
}
