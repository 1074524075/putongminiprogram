import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AdminModule } from './modules/admin/admin.module'
import { AuthModule } from './modules/auth/auth.module'
import { AddressesModule } from './modules/addresses/addresses.module'
import { DatabaseModule } from './modules/database/database.module'
import { HealthModule } from './modules/health/health.module'
import { InventoryModule } from './modules/inventory/inventory.module'
import { OrdersModule } from './modules/orders/orders.module'
import { PaymentsModule } from './modules/payments/payments.module'
import { RiderModule } from './modules/rider/rider.module'
import { ServiceOrdersModule } from './modules/service-orders/service-orders.module'
import { StoreModule } from './modules/store/store.module'
import { UsersModule } from './modules/users/users.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: process.env.NODE_ENV === 'production',
    }),
    AdminModule,
    DatabaseModule,
    HealthModule,
    InventoryModule,
    AuthModule,
    UsersModule,
    AddressesModule,
    StoreModule,
    OrdersModule,
    PaymentsModule,
    RiderModule,
    ServiceOrdersModule,
  ],
})
export class AppModule {}
