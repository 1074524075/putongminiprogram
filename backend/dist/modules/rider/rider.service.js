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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiderService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let RiderService = class RiderService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    formatDate(date) {
        const month = `${date.getMonth() + 1}`.padStart(2, '0');
        const day = `${date.getDate()}`.padStart(2, '0');
        const hour = `${date.getHours()}`.padStart(2, '0');
        const minute = `${date.getMinutes()}`.padStart(2, '0');
        return `${month}-${day} ${hour}:${minute}`;
    }
    mapServiceTitle(code) {
        if (code === 'express') {
            return '服务 · 帮取快递';
        }
        if (code === 'food') {
            return '服务 · 帮取外卖';
        }
        if (code === 'trash') {
            return '服务 · 帮扔垃圾';
        }
        return '服务订单';
    }
    async createDeliveryLog(tx, input) {
        await tx.delivery_logs.create({
            data: {
                biz_type: input.bizType,
                biz_order_id: input.bizOrderId,
                rider_id: input.riderId,
                action: input.action,
                remark: input.remark,
            },
        });
    }
    async getActiveRiderByUserId(userId) {
        const rider = await this.prisma.riders.findFirst({
            where: {
                user_id: userId,
                status: 'active',
            },
        });
        if (!rider) {
            throw new common_1.ForbiddenException('当前账号不是配送员');
        }
        return rider;
    }
    async getProfile(userId) {
        const rider = await this.getActiveRiderByUserId(userId);
        return {
            item: {
                id: rider.id,
                userId: rider.user_id || '',
                name: rider.name,
                mobile: rider.mobile,
                status: rider.status,
                vehicleType: rider.vehicle_type || '',
                notes: rider.notes || '',
            },
        };
    }
    async listStoreOrders(userId) {
        const rider = await this.getActiveRiderByUserId(userId);
        const items = await this.prisma.orders.findMany({
            where: {
                assigned_rider_id: rider.id,
            },
            orderBy: { created_at: 'desc' },
            include: {
                order_items: {
                    orderBy: { created_at: 'asc' },
                    take: 1,
                },
                user_addresses: true,
            },
            take: 30,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                bizType: 'store',
                orderNo: item.order_no,
                status: item.status,
                title: item.order_items[0]?.product_name ? `帮买 · ${item.order_items[0].product_name}` : '帮买订单',
                contactName: item.user_addresses?.contact_name || '',
                contactPhone: item.user_addresses?.mobile || '',
                addressText: item.user_addresses
                    ? `${item.user_addresses.region_text || ''} ${item.user_addresses.address_detail}`.trim()
                    : '',
                createdAt: item.created_at,
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async getStoreOrder(id, userId) {
        const rider = await this.getActiveRiderByUserId(userId);
        const item = await this.prisma.orders.findFirst({
            where: {
                id,
                assigned_rider_id: rider.id,
            },
            include: {
                order_items: true,
                user_addresses: true,
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('订单不存在');
        }
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                status: item.status,
                contactName: item.user_addresses?.contact_name || '',
                contactPhone: item.user_addresses?.mobile || '',
                addressText: item.user_addresses
                    ? `${item.user_addresses.region_text || ''} ${item.user_addresses.address_detail}`.trim()
                    : '',
                remark: item.remark || '',
                createdAtText: this.formatDate(item.created_at),
                items: item.order_items.map((row) => ({
                    id: row.id,
                    productName: row.product_name,
                    skuName: row.sku_name || '',
                    quantity: row.quantity,
                })),
            },
        };
    }
    async listServiceOrders(userId) {
        const rider = await this.getActiveRiderByUserId(userId);
        const items = await this.prisma.service_orders.findMany({
            where: {
                assigned_rider_id: rider.id,
            },
            orderBy: { created_at: 'desc' },
            take: 30,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                bizType: 'service',
                orderNo: item.order_no,
                status: item.status,
                title: this.mapServiceTitle(item.service_type_code),
                contactPhone: item.contact_phone,
                addressText: [item.community, item.building || '', item.dropoff_hint || ''].filter(Boolean).join(' '),
                createdAt: item.created_at,
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async getServiceOrder(id, userId) {
        const rider = await this.getActiveRiderByUserId(userId);
        const item = await this.prisma.service_orders.findFirst({
            where: {
                id,
                assigned_rider_id: rider.id,
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('服务订单不存在');
        }
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                status: item.status,
                title: this.mapServiceTitle(item.service_type_code),
                contactPhone: item.contact_phone,
                addressText: [item.community, item.building || '', item.dropoff_hint || ''].filter(Boolean).join(' '),
                remark: item.remark || '',
                createdAtText: this.formatDate(item.created_at),
            },
        };
    }
    async updateStoreOrderStatus(id, userId, nextStatus) {
        const rider = await this.getActiveRiderByUserId(userId);
        const transitionMap = {
            paid: ['accepted'],
            accepted: ['delivering'],
            delivering: ['delivered'],
        };
        const item = await this.prisma.$transaction(async (tx) => {
            const order = await tx.orders.findFirst({
                where: {
                    id,
                    assigned_rider_id: rider.id,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('订单不存在');
            }
            const allowed = (transitionMap[order.status] || []);
            if (!allowed.includes(nextStatus)) {
                throw new common_1.BadRequestException('当前订单状态不允许执行该操作');
            }
            const now = new Date();
            const updated = await tx.orders.update({
                where: { id: order.id },
                data: {
                    status: nextStatus,
                    delivering_at: nextStatus === 'delivering' ? now : order.delivering_at,
                    updated_at: now,
                },
            });
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: order.status,
                    to_status: nextStatus,
                    operator_type: 'user',
                    operator_id: rider.user_id || null,
                    remark: nextStatus === 'accepted'
                        ? '配送员确认接单'
                        : nextStatus === 'delivering'
                            ? '配送员开始配送'
                            : '配送员确认送达',
                },
            });
            await this.createDeliveryLog(tx, {
                bizType: 'order',
                bizOrderId: order.id,
                riderId: rider.id,
                action: nextStatus === 'accepted'
                    ? 'accepted'
                    : nextStatus === 'delivering'
                        ? 'delivering'
                        : 'delivered',
                remark: nextStatus === 'accepted'
                    ? '配送员确认接单'
                    : nextStatus === 'delivering'
                        ? '配送员开始配送'
                        : '配送员确认送达',
            });
            return updated;
        });
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                status: item.status,
            },
        };
    }
    async updateServiceOrderStatus(id, userId, nextStatus) {
        const rider = await this.getActiveRiderByUserId(userId);
        const transitionMap = {
            paid: ['accepted'],
            accepted: ['processing'],
            processing: ['completed'],
        };
        const item = await this.prisma.$transaction(async (tx) => {
            const order = await tx.service_orders.findFirst({
                where: {
                    id,
                    assigned_rider_id: rider.id,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('服务订单不存在');
            }
            const allowed = (transitionMap[order.status] || []);
            if (!allowed.includes(nextStatus)) {
                throw new common_1.BadRequestException('当前服务订单状态不允许执行该操作');
            }
            const now = new Date();
            const updated = await tx.service_orders.update({
                where: { id: order.id },
                data: {
                    status: nextStatus,
                    accepted_at: nextStatus === 'accepted' ? now : order.accepted_at,
                    started_at: nextStatus === 'processing' ? now : order.started_at,
                    completed_at: nextStatus === 'completed' ? now : order.completed_at,
                    updated_at: now,
                },
            });
            await tx.service_order_status_logs.create({
                data: {
                    service_order_id: order.id,
                    from_status: order.status,
                    to_status: nextStatus,
                    operator_type: 'user',
                    operator_id: rider.user_id || null,
                    remark: nextStatus === 'accepted'
                        ? '配送员确认接单'
                        : nextStatus === 'processing'
                            ? '配送员开始服务'
                            : '配送员完成服务',
                },
            });
            await this.createDeliveryLog(tx, {
                bizType: 'service_order',
                bizOrderId: order.id,
                riderId: rider.id,
                action: nextStatus === 'accepted'
                    ? 'accepted'
                    : nextStatus === 'processing'
                        ? 'started_service'
                        : 'completed',
                remark: nextStatus === 'accepted'
                    ? '配送员确认接单'
                    : nextStatus === 'processing'
                        ? '配送员开始服务'
                        : '配送员完成服务',
            });
            return updated;
        });
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                status: item.status,
            },
        };
    }
};
exports.RiderService = RiderService;
exports.RiderService = RiderService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RiderService);
//# sourceMappingURL=rider.service.js.map