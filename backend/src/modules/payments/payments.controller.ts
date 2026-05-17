import { Body, Controller, Headers, Param, Patch, Post, Req, UseGuards } from '@nestjs/common'
import type { Request } from 'express'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { ConfirmMockPaymentDto } from './dto/confirm-mock-payment.dto'
import { CreatePaymentDto } from './dto/create-payment.dto'
import { PaymentsService } from './payments.service'

type RequestWithRawBody = Request & {
  rawBody?: Buffer
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @UseGuards(AuthGuard)
  createPayment(@Body() dto: CreatePaymentDto, @CurrentUserId() userId: string) {
    return this.paymentsService.createPayment(dto.bizType, dto.bizOrderId, userId)
  }

  @Post('wechat/notify')
  wechatNotify(
    @Req() req: RequestWithRawBody,
    @Headers('wechatpay-serial') serial?: string,
    @Headers('wechatpay-signature') signature?: string,
    @Headers('wechatpay-timestamp') timestamp?: string,
    @Headers('wechatpay-nonce') nonce?: string,
  ) {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {})
    return this.paymentsService.handleWechatPayNotify(rawBody, {
      serial,
      signature,
      timestamp,
      nonce,
    })
  }

  @Post(':id/sync')
  @UseGuards(AuthGuard)
  syncPayment(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.paymentsService.syncPaymentStatus(id, userId)
  }

  @Patch(':id/mock-confirm')
  @UseGuards(AuthGuard)
  confirmMockPayment(
    @Param('id') id: string,
    @Body() dto: ConfirmMockPaymentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.paymentsService.confirmMockPayment(id, userId, dto.thirdPartyTradeNo)
  }
}
