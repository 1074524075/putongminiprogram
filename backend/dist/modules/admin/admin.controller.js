"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const admin_service_1 = require("./admin.service");
const assign_rider_dto_1 = require("./dto/assign-rider.dto");
const complete_refund_dto_1 = require("./dto/complete-refund.dto");
const create_rider_dto_1 = require("./dto/create-rider.dto");
const update_product_status_dto_1 = require("./dto/update-product-status.dto");
const update_rider_dto_1 = require("./dto/update-rider.dto");
const update_service_order_status_dto_1 = require("./dto/update-service-order-status.dto");
const update_sku_dto_1 = require("./dto/update-sku.dto");
const update_store_order_status_dto_1 = require("./dto/update-store-order-status.dto");
const upload_image_dto_1 = require("./dto/upload-image.dto");
const upsert_product_dto_1 = require("./dto/upsert-product.dto");
let AdminController = class AdminController {
    constructor(adminService) {
        this.adminService = adminService;
    }
    getDashboard() {
        return this.adminService.getDashboard();
    }
    listProducts() {
        return this.adminService.listProducts();
    }
    listRiders() {
        return this.adminService.listRiders();
    }
    listLoginUsers(keyword) {
        return this.adminService.listLoginUsers(keyword);
    }
    createRider(dto) {
        return this.adminService.createRider(dto);
    }
    updateRider(id, dto) {
        return this.adminService.updateRider(id, dto);
    }
    listProductCategories() {
        return this.adminService.listProductCategories();
    }
    createProduct(dto) {
        return this.adminService.createProduct(dto);
    }
    updateProduct(id, dto) {
        return this.adminService.updateProduct(id, dto);
    }
    updateProductStatus(id, dto) {
        return this.adminService.updateProductStatus(id, dto.status);
    }
    updateSku(id, dto) {
        return this.adminService.updateSku(id, dto);
    }
    listInventoryLogs() {
        return this.adminService.listInventoryLogs();
    }
    completeStoreOrderRefund(id, dto) {
        return this.adminService.completeStoreOrderRefund(id, dto);
    }
    updateStoreOrderStatus(id, dto) {
        return this.adminService.updateStoreOrderStatus(id, dto.nextStatus);
    }
    assignStoreOrderRider(id, dto) {
        return this.adminService.assignStoreOrderRider(id, dto.riderId);
    }
    uploadImage(file, dto, req) {
        if (!file) {
            throw new common_1.BadRequestException('请先选择图片文件');
        }
        return this.adminService.uploadImage(file, dto, req);
    }
    listStoreOrders() {
        return this.adminService.listStoreOrders();
    }
    listServiceOrders() {
        return this.adminService.listServiceOrders();
    }
    updateServiceOrderStatus(id, dto) {
        return this.adminService.updateServiceOrderStatus(id, dto.nextStatus);
    }
    assignServiceOrderRider(id, dto) {
        return this.adminService.assignServiceOrderRider(id, dto.riderId);
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('dashboard'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getDashboard", null);
__decorate([
    (0, common_1.Get)('products'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listProducts", null);
__decorate([
    (0, common_1.Get)('riders'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listRiders", null);
__decorate([
    (0, common_1.Get)('login-users'),
    __param(0, (0, common_1.Query)('keyword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listLoginUsers", null);
__decorate([
    (0, common_1.Post)('riders'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_rider_dto_1.CreateRiderDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createRider", null);
__decorate([
    (0, common_1.Patch)('riders/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_rider_dto_1.UpdateRiderDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateRider", null);
__decorate([
    (0, common_1.Get)('product-categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listProductCategories", null);
__decorate([
    (0, common_1.Post)('products'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [upsert_product_dto_1.UpsertProductDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createProduct", null);
__decorate([
    (0, common_1.Patch)('products/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, upsert_product_dto_1.UpsertProductDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateProduct", null);
__decorate([
    (0, common_1.Patch)('products/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_product_status_dto_1.UpdateProductStatusDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateProductStatus", null);
__decorate([
    (0, common_1.Patch)('skus/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_sku_dto_1.UpdateSkuDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSku", null);
__decorate([
    (0, common_1.Get)('inventory-logs'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listInventoryLogs", null);
__decorate([
    (0, common_1.Patch)('orders/:id/complete-refund'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, complete_refund_dto_1.CompleteRefundDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "completeStoreOrderRefund", null);
__decorate([
    (0, common_1.Patch)('orders/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_store_order_status_dto_1.UpdateStoreOrderStatusDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateStoreOrderStatus", null);
__decorate([
    (0, common_1.Patch)('orders/:id/assign-rider'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assign_rider_dto_1.AssignRiderDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "assignStoreOrderRider", null);
__decorate([
    (0, common_1.Post)('uploads/image'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, upload_image_dto_1.UploadImageDto, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "uploadImage", null);
__decorate([
    (0, common_1.Get)('orders'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listStoreOrders", null);
__decorate([
    (0, common_1.Get)('service-orders'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listServiceOrders", null);
__decorate([
    (0, common_1.Patch)('service-orders/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_service_order_status_dto_1.UpdateServiceOrderStatusDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateServiceOrderStatus", null);
__decorate([
    (0, common_1.Patch)('service-orders/:id/assign-rider'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assign_rider_dto_1.AssignRiderDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "assignServiceOrderRider", null);
exports.AdminController = AdminController = __decorate([
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map