import { IsIn } from 'class-validator'

export class UpdateRiderServiceOrderStatusDto {
  @IsIn(['accepted', 'processing', 'completed'])
  nextStatus!: 'accepted' | 'processing' | 'completed'
}
