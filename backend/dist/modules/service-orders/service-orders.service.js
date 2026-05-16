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
exports.ServiceOrdersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let ServiceOrdersService = class ServiceOrdersService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    isUuid(value) {
        if (!value) {
            return false;
        }
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    }
    buildOrderNo() {
        const now = new Date();
        const y = now.getFullYear();
        const m = `${now.getMonth() + 1}`.padStart(2, '0');
        const d = `${now.getDate()}`.padStart(2, '0');
        const hh = `${now.getHours()}`.padStart(2, '0');
        const mm = `${now.getMinutes()}`.padStart(2, '0');
        const ss = `${now.getSeconds()}`.padStart(2, '0');
        const rand = `${Math.floor(Math.random() * 1000000)}`.padStart(6, '0');
        return `SV${y}${m}${d}${hh}${mm}${ss}${rand}`;
    }
    mapTitle(code) {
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
    formatDate(date) {
        const month = `${date.getMonth() + 1}`.padStart(2, '0');
        const day = `${date.getDate()}`.padStart(2, '0');
        const hour = `${date.getHours()}`.padStart(2, '0');
        const minute = `${date.getMinutes()}`.padStart(2, '0');
        return `${month}-${day} ${hour}:${minute}`;
    }
    async list(userId) {
        const items = await this.prisma.service_orders.findMany({
            where: { user_id: userId },
            orderBy: { created_at: 'desc' },
            take: 20,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                bizType: 'service',
                orderNo: item.order_no,
                title: this.mapTitle(item.service_type_code),
                status: item.status,
                feeAmount: Number(item.fee_amount),
                itemCount: 1,
                createdAt: item.created_at,
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async findOne(id, userId) {
        const item = await this.prisma.service_orders.findFirst({
            where: {
                id,
                user_id: userId,
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('服务订单不存在');
        }
        return {
            item: {
                id: item.id,
                bizType: 'service',
                orderNo: item.order_no,
                title: this.mapTitle(item.service_type_code),
                status: item.status,
                serviceTypeCode: item.service_type_code,
                community: item.community,
                building: item.building || '',
                pickupPoint: item.pickup_point || '',
                pickupCode: item.pickup_code || '',
                dropoffHint: item.dropoff_hint || '',
                orderInfo: item.order_info || '',
                trashType: item.trash_type || '',
                timeSlot: item.time_slot || '',
                contactPhone: item.contact_phone,
                remark: item.remark || '',
                feeAmount: Number(item.fee_amount),
                createdAt: item.created_at,
                createdAtText: this.formatDate(item.created_at),
            },
        };
    }
    async create(dto, userId) {
        const serviceTypeCode = dto.serviceTypeCode.trim();
        const feeAmount = 6;
        const created = await this.prisma.$transaction(async (tx) => {
            const item = await tx.service_orders.create({
                data: {
                    order_no: this.buildOrderNo(),
                    user_id: userId,
                    service_type_code: serviceTypeCode,
                    community: dto.community.trim(),
                    building: dto.building?.trim() || null,
                    pickup_point: dto.pickupPoint?.trim() || null,
                    pickup_code: dto.pickupCode?.trim() || null,
                    dropoff_hint: dto.dropoffHint?.trim() || null,
                    order_info: dto.orderInfo?.trim() || null,
                    trash_type: dto.trashType?.trim() || null,
                    time_slot: dto.timeSlot?.trim() || null,
                    contact_phone: dto.contactPhone.trim(),
                    remark: dto.remark?.trim() || null,
                    status: 'pending_payment',
                    fee_amount: feeAmount,
                    paid_amount: 0,
                },
            });
            await tx.service_order_status_logs.create({
                data: {
                    service_order_id: item.id,
                    from_status: null,
                    to_status: 'pending_payment',
                    operator_type: 'user',
                    operator_id: this.isUuid(userId) ? userId : null,
                    remark: '用户提交服务订单',
                },
            });
            return item;
        });
        return {
            item: {
                id: created.id,
                orderNo: created.order_no,
                status: created.status,
                feeAmount: Number(created.fee_amount),
            },
        };
    }
};
exports.ServiceOrdersService = ServiceOrdersService;
exports.ServiceOrdersService = ServiceOrdersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ServiceOrdersService);
//# sourceMappingURL=service-orders.service.js.map