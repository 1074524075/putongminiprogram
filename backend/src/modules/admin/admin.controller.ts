import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Request } from 'express'
import { AdminService } from './admin.service'
import { AssignRiderDto } from './dto/assign-rider.dto'
import { CompleteRefundDto } from './dto/complete-refund.dto'
import { CreateRiderDto } from './dto/create-rider.dto'
import { UpdateProductStatusDto } from './dto/update-product-status.dto'
import { UpdateRiderDto } from './dto/update-rider.dto'
import { UpdateServiceOrderStatusDto } from './dto/update-service-order-status.dto'
import { UpdateSkuDto } from './dto/update-sku.dto'
import { UpdateStoreOrderStatusDto } from './dto/update-store-order-status.dto'
import { UploadImageDto } from './dto/upload-image.dto'
import { UpsertProductDto } from './dto/upsert-product.dto'

type UploadedImageFile = {
  originalname: string
  mimetype: string
  buffer: Buffer
}

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard()
  }

  @Get('products')
  listProducts() {
    return this.adminService.listProducts()
  }

  @Get('riders')
  listRiders() {
    return this.adminService.listRiders()
  }

  @Get('login-users')
  listLoginUsers(@Query('keyword') keyword?: string) {
    return this.adminService.listLoginUsers(keyword)
  }

  @Post('riders')
  createRider(@Body() dto: CreateRiderDto) {
    return this.adminService.createRider(dto)
  }

  @Patch('riders/:id')
  updateRider(@Param('id') id: string, @Body() dto: UpdateRiderDto) {
    return this.adminService.updateRider(id, dto)
  }

  @Get('product-categories')
  listProductCategories() {
    return this.adminService.listProductCategories()
  }

  @Post('products')
  createProduct(@Body() dto: UpsertProductDto) {
    return this.adminService.createProduct(dto)
  }

  @Patch('products/:id')
  updateProduct(@Param('id') id: string, @Body() dto: UpsertProductDto) {
    return this.adminService.updateProduct(id, dto)
  }

  @Patch('products/:id/status')
  updateProductStatus(@Param('id') id: string, @Body() dto: UpdateProductStatusDto) {
    return this.adminService.updateProductStatus(id, dto.status)
  }

  @Patch('skus/:id')
  updateSku(@Param('id') id: string, @Body() dto: UpdateSkuDto) {
    return this.adminService.updateSku(id, dto)
  }

  @Get('inventory-logs')
  listInventoryLogs() {
    return this.adminService.listInventoryLogs()
  }

  @Patch('orders/:id/complete-refund')
  completeStoreOrderRefund(@Param('id') id: string, @Body() dto: CompleteRefundDto) {
    return this.adminService.completeStoreOrderRefund(id, dto)
  }

  @Patch('orders/:id/status')
  updateStoreOrderStatus(@Param('id') id: string, @Body() dto: UpdateStoreOrderStatusDto) {
    return this.adminService.updateStoreOrderStatus(id, dto.nextStatus)
  }

  @Patch('orders/:id/assign-rider')
  assignStoreOrderRider(@Param('id') id: string, @Body() dto: AssignRiderDto) {
    return this.adminService.assignStoreOrderRider(id, dto.riderId)
  }

  @Post('uploads/image')
  @UseInterceptors(FileInterceptor('file'))
  uploadImage(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() dto: UploadImageDto,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('请先选择图片文件')
    }
    return this.adminService.uploadImage(file, dto, req)
  }

  @Get('orders')
  listStoreOrders() {
    return this.adminService.listStoreOrders()
  }

  @Get('service-orders')
  listServiceOrders() {
    return this.adminService.listServiceOrders()
  }

  @Patch('service-orders/:id/status')
  updateServiceOrderStatus(@Param('id') id: string, @Body() dto: UpdateServiceOrderStatusDto) {
    return this.adminService.updateServiceOrderStatus(id, dto.nextStatus)
  }

  @Patch('service-orders/:id/assign-rider')
  assignServiceOrderRider(@Param('id') id: string, @Body() dto: AssignRiderDto) {
    return this.adminService.assignServiceOrderRider(id, dto.riderId)
  }
}
