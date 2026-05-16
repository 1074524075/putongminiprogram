import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module'
import { RiderController } from './rider.controller'
import { RiderService } from './rider.service'

@Module({
  imports: [AuthModule],
  controllers: [RiderController],
  providers: [RiderService],
  exports: [RiderService],
})
export class RiderModule {}
