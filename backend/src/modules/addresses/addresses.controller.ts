import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common'
import { AddressesService } from './addresses.service'
import { CreateAddressDto } from './dto/create-address.dto'
import { UpdateAddressDto } from './dto/update-address.dto'

@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  list() {
    return this.addressesService.list()
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.addressesService.findOne(id)
  }

  @Post()
  create(@Body() dto: CreateAddressDto) {
    return this.addressesService.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAddressDto) {
    return this.addressesService.update(id, dto)
  }

  @Patch(':id/default')
  setDefault(@Param('id') id: string) {
    return this.addressesService.setDefault(id)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.addressesService.remove(id)
  }
}
