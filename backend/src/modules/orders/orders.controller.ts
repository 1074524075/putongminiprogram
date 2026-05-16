import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { ApplyRefundDto } from './dto/apply-refund.dto'
import { OrdersService } from './orders.service'
import { CreateStoreOrderDto } from './dto/create-store-order.dto'

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(@CurrentUserId() userId: string) {
    return this.ordersService.list(userId)
  }

  @Get('store')
  listStoreOrders(@CurrentUserId() userId: string) {
    return this.ordersService.list(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.ordersService.findOne(id, userId)
  }

  @Post(':id/refund')
  applyRefund(
    @Param('id') id: string,
    @Body() dto: ApplyRefundDto,
    @CurrentUserId() userId: string,
  ) {
    return this.ordersService.applyRefund(id, userId, dto)
  }

  @Patch(':id/confirm-receipt')
  confirmReceipt(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.ordersService.confirmReceipt(id, userId)
  }

  @Post('store')
  createStoreOrder(@Body() dto: CreateStoreOrderDto, @CurrentUserId() userId: string) {
    return this.ordersService.createStoreOrder(dto, userId)
  }
}
