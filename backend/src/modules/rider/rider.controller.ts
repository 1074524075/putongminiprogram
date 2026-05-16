import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { UpdateRiderServiceOrderStatusDto } from './dto/update-rider-service-order-status.dto'
import { UpdateRiderStoreOrderStatusDto } from './dto/update-rider-store-order-status.dto'
import { RiderService } from './rider.service'

@Controller('rider')
@UseGuards(AuthGuard)
export class RiderController {
  constructor(private readonly riderService: RiderService) {}

  @Get('profile')
  getProfile(@CurrentUserId() userId: string) {
    return this.riderService.getProfile(userId)
  }

  @Get('orders')
  listStoreOrders(@CurrentUserId() userId: string) {
    return this.riderService.listStoreOrders(userId)
  }

  @Get('orders/:id')
  getStoreOrder(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.riderService.getStoreOrder(id, userId)
  }

  @Get('service-orders')
  listServiceOrders(@CurrentUserId() userId: string) {
    return this.riderService.listServiceOrders(userId)
  }

  @Get('service-orders/:id')
  getServiceOrder(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.riderService.getServiceOrder(id, userId)
  }

  @Patch('orders/:id/status')
  updateStoreOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateRiderStoreOrderStatusDto,
    @CurrentUserId() userId: string,
  ) {
    return this.riderService.updateStoreOrderStatus(id, userId, dto.nextStatus)
  }

  @Patch('service-orders/:id/status')
  updateServiceOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateRiderServiceOrderStatusDto,
    @CurrentUserId() userId: string,
  ) {
    return this.riderService.updateServiceOrderStatus(id, userId, dto.nextStatus)
  }
}
