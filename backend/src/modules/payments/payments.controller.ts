import { Body, Controller, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { ConfirmMockPaymentDto } from './dto/confirm-mock-payment.dto'
import { CreatePaymentDto } from './dto/create-payment.dto'
import { PaymentsService } from './payments.service'

@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  createPayment(@Body() dto: CreatePaymentDto, @CurrentUserId() userId: string) {
    return this.paymentsService.createPayment(dto.bizType, dto.bizOrderId, userId)
  }

  @Patch(':id/mock-confirm')
  confirmMockPayment(
    @Param('id') id: string,
    @Body() dto: ConfirmMockPaymentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.paymentsService.confirmMockPayment(id, userId, dto.thirdPartyTradeNo)
  }
}
