import { IsOptional, IsString, Length } from 'class-validator'

export class ConfirmMockPaymentDto {
  @IsOptional()
  @IsString()
  @Length(0, 64)
  thirdPartyTradeNo?: string
}
