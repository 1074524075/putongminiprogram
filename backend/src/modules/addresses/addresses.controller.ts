import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { AddressesService } from './addresses.service'
import { CreateAddressDto } from './dto/create-address.dto'
import { UpdateAddressDto } from './dto/update-address.dto'

@Controller('addresses')
@UseGuards(AuthGuard)
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  list(@CurrentUserId() userId: string) {
    return this.addressesService.list(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.addressesService.findOne(id, userId)
  }

  @Post()
  create(@Body() dto: CreateAddressDto, @CurrentUserId() userId: string) {
    return this.addressesService.create(dto, userId)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAddressDto, @CurrentUserId() userId: string) {
    return this.addressesService.update(id, dto, userId)
  }

  @Patch(':id/default')
  setDefault(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.addressesService.setDefault(id, userId)
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.addressesService.remove(id, userId)
  }
}
