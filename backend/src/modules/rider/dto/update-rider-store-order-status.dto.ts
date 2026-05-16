import { IsIn } from 'class-validator'

export class UpdateRiderStoreOrderStatusDto {
  @IsIn(['accepted', 'delivering', 'delivered'])
  nextStatus!: 'accepted' | 'delivering' | 'delivered'
}
