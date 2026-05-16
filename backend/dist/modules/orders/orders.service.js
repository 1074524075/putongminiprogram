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
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let OrdersService = class OrdersService {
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
        return `BM${y}${m}${d}${hh}${mm}${ss}${rand}`;
    }
    buildRefundNo() {
        const now = new Date();
        const y = now.getFullYear();
        const m = `${now.getMonth() + 1}`.padStart(2, '0');
        const d = `${now.getDate()}`.padStart(2, '0');
        const hh = `${now.getHours()}`.padStart(2, '0');
        const mm = `${now.getMinutes()}`.padStart(2, '0');
        const ss = `${now.getSeconds()}`.padStart(2, '0');
        const rand = `${Math.floor(Math.random() * 1000000)}`.padStart(6, '0');
        return `RF${y}${m}${d}${hh}${mm}${ss}${rand}`;
    }
    formatOrder(order) {
        return {
            id: order.id,
            orderNo: order.order_no,
            status: order.status,
            goodsAmount: Number(order.goods_amount),
            deliveryFee: Number(order.delivery_fee),
            payableAmount: Number(order.payable_amount),
            createdAt: order.created_at,
        };
    }
    async list(userId) {
        const items = await this.prisma.orders.findMany({
            where: { user_id: userId },
            orderBy: { created_at: 'desc' },
            include: {
                order_items: true,
            },
            take: 20,
        });
        return {
            items: items.map((item) => ({
                ...this.formatOrder(item),
                bizType: 'store',
                title: item.order_items[0]?.product_name ? `帮买 · ${item.order_items[0].product_name}` : '帮买订单',
                itemCount: item.order_items.reduce((sum, row) => sum + row.quantity, 0),
            })),
        };
    }
    async findOne(id, userId) {
        const item = await this.prisma.orders.findFirst({
            where: {
                id,
                user_id: userId,
            },
            include: {
                order_items: true,
                user_addresses: true,
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('订单不存在');
        }
        const latestRefund = await this.prisma.refunds.findFirst({
            where: {
                biz_type: 'order',
                biz_order_id: item.id,
                user_id: userId,
            },
            orderBy: {
                created_at: 'desc',
            },
        });
        const canApplyRefundStatuses = new Set(['paid', 'accepted', 'processing', 'picking', 'delivering', 'delivered', 'completed']);
        return {
            item: {
                ...this.formatOrder(item),
                bizType: 'store',
                address: item.user_addresses
                    ? {
                        id: item.user_addresses.id,
                        contactName: item.user_addresses.contact_name,
                        phone: item.user_addresses.mobile,
                        region: item.user_addresses.region_text || '',
                        detail: item.user_addresses.address_detail,
                    }
                    : null,
                canConfirmReceipt: item.status === 'delivered',
                canApplyRefund: canApplyRefundStatuses.has(item.status),
                refund: latestRefund == null
                    ? null
                    : {
                        id: latestRefund.id,
                        refundNo: latestRefund.refund_no,
                        status: latestRefund.status,
                        reason: latestRefund.reason || '',
                        refundAmount: Number(latestRefund.refund_amount),
                        appliedAt: latestRefund.applied_at,
                        completedAt: latestRefund.completed_at,
                    },
                items: item.order_items.map((row) => ({
                    id: row.id,
                    productId: row.product_id || '',
                    skuId: row.sku_id || '',
                    productName: row.product_name,
                    skuName: row.sku_name || '',
                    unitPrice: Number(row.unit_price),
                    quantity: row.quantity,
                    totalAmount: Number(row.total_amount),
                })),
            },
        };
    }
    async applyRefund(id, userId, dto) {
        const result = await this.prisma.$transaction(async (tx) => {
            const order = await tx.orders.findFirst({
                where: {
                    id,
                    user_id: userId,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('订单不存在');
            }
            if (order.status === 'refunded') {
                throw new common_1.BadRequestException('订单已退款完成，请勿重复申请');
            }
            const existingRefund = await tx.refunds.findFirst({
                where: {
                    biz_type: 'order',
                    biz_order_id: order.id,
                    user_id: userId,
                    status: {
                        in: ['pending', 'approved', 'completed'],
                    },
                },
                orderBy: {
                    created_at: 'desc',
                },
            });
            if (existingRefund?.status === 'pending' || existingRefund?.status === 'approved') {
                return {
                    orderStatus: order.status === 'refund_pending' ? order.status : 'refund_pending',
                    refund: existingRefund,
                    reused: true,
                };
            }
            if (existingRefund?.status === 'completed') {
                throw new common_1.BadRequestException('该订单退款已完成');
            }
            const allowedStatuses = new Set(['paid', 'accepted', 'processing', 'picking', 'delivering', 'delivered', 'completed']);
            if (!allowedStatuses.has(order.status)) {
                throw new common_1.BadRequestException('当前订单状态不支持申请退款');
            }
            const now = new Date();
            await tx.orders.update({
                where: { id: order.id },
                data: {
                    status: 'refund_pending',
                    updated_at: now,
                },
            });
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: order.status,
                    to_status: 'refund_pending',
                    operator_type: 'user',
                    operator_id: this.isUuid(userId) ? userId : null,
                    remark: dto.reason?.trim() || '用户发起退款申请',
                },
            });
            const refund = await tx.refunds.create({
                data: {
                    refund_no: this.buildRefundNo(),
                    biz_type: 'order',
                    biz_order_id: order.id,
                    user_id: userId,
                    refund_amount: order.paid_amount || order.payable_amount,
                    reason: dto.reason?.trim() || null,
                    status: 'pending',
                    applied_at: now,
                },
            });
            return {
                orderStatus: 'refund_pending',
                refund,
                reused: false,
            };
        });
        return {
            item: {
                orderId: id,
                orderStatus: result.orderStatus,
                reused: result.reused,
                refund: {
                    id: result.refund.id,
                    refundNo: result.refund.refund_no,
                    status: result.refund.status,
                    reason: result.refund.reason || '',
                    refundAmount: Number(result.refund.refund_amount),
                    appliedAt: result.refund.applied_at,
                    completedAt: result.refund.completed_at,
                },
            },
        };
    }
    async confirmReceipt(id, userId) {
        const result = await this.prisma.$transaction(async (tx) => {
            const order = await tx.orders.findFirst({
                where: {
                    id,
                    user_id: userId,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('订单不存在');
            }
            if (order.status !== 'delivered') {
                throw new common_1.BadRequestException('当前订单还不能确认收货');
            }
            const now = new Date();
            const updated = await tx.orders.update({
                where: { id: order.id },
                data: {
                    status: 'completed',
                    completed_at: now,
                    updated_at: now,
                },
            });
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: order.status,
                    to_status: 'completed',
                    operator_type: 'user',
                    operator_id: this.isUuid(userId) ? userId : null,
                    remark: '用户确认收货',
                },
            });
            if (order.assigned_rider_id) {
                await tx.delivery_logs.create({
                    data: {
                        biz_type: 'order',
                        biz_order_id: order.id,
                        rider_id: order.assigned_rider_id,
                        action: 'completed',
                        remark: '用户确认收货，订单完成',
                    },
                });
            }
            return updated;
        });
        return {
            item: {
                id: result.id,
                orderNo: result.order_no,
                status: result.status,
            },
        };
    }
    async createStoreOrder(dto, userId) {
        const address = await this.prisma.user_addresses.findFirst({
            where: {
                id: dto.addressId,
                user_id: userId,
                status: 'active',
            },
        });
        if (!address) {
            throw new common_1.NotFoundException('配送地址不存在');
        }
        const created = await this.prisma.$transaction(async (tx) => {
            const normalizedItems = [];
            for (const item of dto.items) {
                const product = await tx.products.findFirst({
                    where: {
                        id: item.productId,
                        status: 'on_sale',
                    },
                    include: {
                        product_skus: {
                            where: {
                                status: 'enabled',
                            },
                            orderBy: [{ created_at: 'asc' }],
                        },
                    },
                });
                if (!product) {
                    throw new common_1.BadRequestException(`商品不存在或未上架: ${item.productId}`);
                }
                const sku = item.skuId
                    ? product.product_skus.find((row) => row.id === item.skuId)
                    : product.product_skus[0];
                if (!sku) {
                    throw new common_1.BadRequestException(`商品缺少可用规格: ${product.name}`);
                }
                const quantity = Number(item.quantity || 0);
                if (!Number.isInteger(quantity) || quantity < 1) {
                    throw new common_1.BadRequestException(`商品数量不合法: ${product.name}`);
                }
                if (sku.stock < quantity) {
                    throw new common_1.BadRequestException(`${product.name} 库存不足，当前仅剩 ${sku.stock}${product.unit || '件'}`);
                }
                const unitPrice = Number(sku.price);
                normalizedItems.push({
                    productId: product.id,
                    skuId: sku.id,
                    productName: product.name,
                    skuName: sku.sku_name || product.unit || '默认规格',
                    unitPrice,
                    quantity,
                    totalAmount: Number((unitPrice * quantity).toFixed(2)),
                });
            }
            const goodsAmount = Number(normalizedItems.reduce((sum, item) => sum + item.totalAmount, 0).toFixed(2));
            const deliveryFee = goodsAmount > 0 ? 4 : 0;
            const payableAmount = Number((goodsAmount + deliveryFee).toFixed(2));
            const status = dto.submitAsPaid ? 'paid' : 'pending_payment';
            const order = await tx.orders.create({
                data: {
                    order_no: this.buildOrderNo(),
                    user_id: userId,
                    address_id: address.id,
                    status,
                    goods_amount: goodsAmount,
                    delivery_fee: deliveryFee,
                    discount_amount: 0,
                    payable_amount: payableAmount,
                    paid_amount: dto.submitAsPaid ? payableAmount : 0,
                    paid_at: dto.submitAsPaid ? new Date() : null,
                    remark: dto.remark?.trim() || null,
                },
            });
            for (const item of normalizedItems) {
                await tx.order_items.create({
                    data: {
                        order_id: order.id,
                        product_id: item.productId,
                        sku_id: item.skuId,
                        product_name: item.productName,
                        sku_name: item.skuName || '默认规格',
                        unit_price: item.unitPrice,
                        quantity: item.quantity,
                        total_amount: item.totalAmount,
                    },
                });
            }
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: null,
                    to_status: status,
                    operator_type: 'user',
                    operator_id: this.isUuid(userId) ? userId : null,
                    remark: '用户提交帮买订单',
                },
            });
            return order;
        });
        return {
            item: {
                ...this.formatOrder(created),
                addressId: address.id,
            },
        };
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map