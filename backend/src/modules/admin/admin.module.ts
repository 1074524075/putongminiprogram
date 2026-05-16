import { Module } from '@nestjs/common'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'
import { InventoryModule } from '../inventory/inventory.module'
import { StorageModule } from '../storage/storage.module'

@Module({
  imports: [StorageModule, InventoryModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
