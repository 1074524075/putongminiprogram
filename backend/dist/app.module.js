"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const admin_module_1 = require("./modules/admin/admin.module");
const auth_module_1 = require("./modules/auth/auth.module");
const addresses_module_1 = require("./modules/addresses/addresses.module");
const database_module_1 = require("./modules/database/database.module");
const health_module_1 = require("./modules/health/health.module");
const inventory_module_1 = require("./modules/inventory/inventory.module");
const orders_module_1 = require("./modules/orders/orders.module");
const payments_module_1 = require("./modules/payments/payments.module");
const rider_module_1 = require("./modules/rider/rider.module");
const service_orders_module_1 = require("./modules/service-orders/service-orders.module");
const store_module_1 = require("./modules/store/store.module");
const users_module_1 = require("./modules/users/users.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                ignoreEnvFile: process.env.NODE_ENV === 'production',
            }),
            admin_module_1.AdminModule,
            database_module_1.DatabaseModule,
            health_module_1.HealthModule,
            inventory_module_1.InventoryModule,
            auth_module_1.AuthModule,
            users_module_1.UsersModule,
            addresses_module_1.AddressesModule,
            store_module_1.StoreModule,
            orders_module_1.OrdersModule,
            payments_module_1.PaymentsModule,
            rider_module_1.RiderModule,
            service_orders_module_1.ServiceOrdersModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map