import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { OrdersService } from './orders.service'
import { CreateStoreOrderDto } from './dto/create-store-order.dto'

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(@Query('userId') userId?: string) {
    return this.ordersService.list(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Query('userId') userId?: string) {
    return this.ordersService.findOne(id, userId)
  }

  @Post('store')
  createStoreOrder(@Body() dto: CreateStoreOrderDto) {
    return this.ordersService.createStoreOrder(dto)
  }
}
