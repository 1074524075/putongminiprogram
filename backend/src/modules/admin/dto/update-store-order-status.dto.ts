import { IsIn } from 'class-validator'

export class UpdateStoreOrderStatusDto {
  @IsIn(['accepted', 'delivering', 'delivered', 'completed', 'cancelled'])
  nextStatus!: 'accepted' | 'delivering' | 'delivered' | 'completed' | 'cancelled'
}
