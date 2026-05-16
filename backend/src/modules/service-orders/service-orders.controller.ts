import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { CreateServiceOrderDto } from './dto/create-service-order.dto'
import { ServiceOrdersService } from './service-orders.service'

@Controller('service-orders')
@UseGuards(AuthGuard)
export class ServiceOrdersController {
  constructor(private readonly serviceOrdersService: ServiceOrdersService) {}

  @Get()
  list(@CurrentUserId() userId: string) {
    return this.serviceOrdersService.list(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.serviceOrdersService.findOne(id, userId)
  }

  @Post()
  create(@Body() dto: CreateServiceOrderDto, @CurrentUserId() userId: string) {
    return this.serviceOrdersService.create(dto, userId)
  }
}
