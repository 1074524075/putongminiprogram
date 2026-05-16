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
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const inventory_service_1 = require("../inventory/inventory.service");
const prisma_service_1 = require("../database/prisma.service");
const storage_service_1 = require("../storage/storage.service");
const url_helper_1 = require("../../common/url.helper");
let AdminService = class AdminService {
    constructor(prisma, storageService, inventoryService) {
        this.prisma = prisma;
        this.storageService = storageService;
        this.inventoryService = inventoryService;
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
    getStoreOrderTransitionMap() {
        return {
            pending_payment: ['cancelled'],
            paid: ['accepted', 'cancelled'],
            accepted: ['delivering', 'cancelled'],
            delivering: ['delivered', 'cancelled'],
            delivered: ['completed'],
        };
    }
    getServiceOrderTransitionMap() {
        return {
            pending_payment: ['cancelled'],
            paid: ['accepted', 'cancelled'],
            accepted: ['processing', 'cancelled'],
            processing: ['completed'],
        };
    }
    ensureNextStatusAllowed(currentStatus, nextStatus, transitionMap) {
        const allowed = transitionMap[currentStatus] || [];
        if (!allowed.includes(nextStatus)) {
            throw new common_1.BadRequestException(`当前状态不允许流转到 ${nextStatus}`);
        }
    }
    buildStoreOrderStatusRemark(nextStatus) {
        if (nextStatus === 'accepted') {
            return '后台接单';
        }
        if (nextStatus === 'delivering') {
            return '后台更新为配送中';
        }
        if (nextStatus === 'delivered') {
            return '后台标记已送达';
        }
        if (nextStatus === 'completed') {
            return '后台完成订单';
        }
        if (nextStatus === 'cancelled') {
            return '后台取消订单';
        }
        return '后台更新订单状态';
    }
    buildServiceOrderStatusRemark(nextStatus) {
        if (nextStatus === 'accepted') {
            return '后台接单';
        }
        if (nextStatus === 'processing') {
            return '后台更新为服务处理中';
        }
        if (nextStatus === 'completed') {
            return '后台完成服务订单';
        }
        if (nextStatus === 'cancelled') {
            return '后台取消服务订单';
        }
        return '后台更新服务订单状态';
    }
    async createDeliveryLog(tx, input) {
        await tx.delivery_logs.create({
            data: {
                biz_type: input.bizType,
                biz_order_id: input.bizOrderId,
                rider_id: input.riderId,
                action: input.action,
                remark: input.remark?.trim() || null,
            },
        });
    }
    normalizeDecimal(raw) {
        if (raw == null || raw === '') {
            return null;
        }
        const value = Number(raw);
        if (!Number.isFinite(value) || value < 0) {
            throw new common_1.BadRequestException('金额格式不正确');
        }
        return Number(value.toFixed(2));
    }
    validateProductPayload(dto) {
        const trimmedName = dto.name.trim();
        if (!trimmedName) {
            throw new common_1.BadRequestException('商品名称必填');
        }
        if (!dto.categoryId.trim()) {
            throw new common_1.BadRequestException('商品分类必填');
        }
        if (!dto.unit?.trim()) {
            throw new common_1.BadRequestException('商品单位必填');
        }
        if (!dto.coverUrl?.trim()) {
            throw new common_1.BadRequestException('商品封面图必填');
        }
        if (!dto.description?.trim()) {
            throw new common_1.BadRequestException('商品描述必填');
        }
        if (!dto.skus?.length) {
            throw new common_1.BadRequestException('至少需要一个 SKU');
        }
        for (const sku of dto.skus) {
            if (!sku.skuName.trim()) {
                throw new common_1.BadRequestException('SKU 规格名称必填');
            }
            if (sku.stock < 0) {
                throw new common_1.BadRequestException('SKU 库存不能小于 0');
            }
            const price = this.normalizeDecimal(sku.price);
            if (price == null || price <= 0) {
                throw new common_1.BadRequestException('SKU 售价必须大于 0');
            }
            const originalPrice = this.normalizeDecimal(sku.originalPrice);
            if (originalPrice != null && originalPrice < price) {
                throw new common_1.BadRequestException('SKU 原价不能低于售价');
            }
        }
    }
    async assertCategoryExists(categoryId) {
        const category = await this.prisma.product_categories.findUnique({
            where: { id: categoryId },
        });
        if (!category) {
            throw new common_1.NotFoundException('商品分类不存在');
        }
        return category;
    }
    async ensureDefaultCategory() {
        await this.prisma.product_categories.upsert({
            where: {
                id: '11111111-1111-4111-8111-111111111111',
            },
            update: {
                name: '测试分类',
                status: 'enabled',
                sort_order: 1,
            },
            create: {
                id: '11111111-1111-4111-8111-111111111111',
                name: '测试分类',
                status: 'enabled',
                sort_order: 1,
            },
        });
    }
    mapProductItem(item) {
        return {
            id: item.id,
            name: item.name,
            categoryId: item.category_id,
            categoryName: item.product_categories.name,
            status: item.status,
            unit: item.unit || '',
            subtitle: item.subtitle || '',
            description: item.description || '',
            coverUrl: item.cover_url || '',
            sortOrder: item.sort_order,
            skuCount: item.product_skus.length,
            priceText: item.product_skus[0] ? `¥${Number(item.product_skus[0].price).toFixed(2)}` : '-',
            stock: item.product_skus.reduce((sum, sku) => sum + sku.stock, 0),
            createdAtText: this.formatDate(item.created_at),
            skus: item.product_skus.map((sku) => ({
                id: sku.id,
                skuName: sku.sku_name,
                price: Number(sku.price),
                originalPrice: sku.original_price == null ? null : Number(sku.original_price),
                stock: sku.stock,
                status: sku.status,
            })),
        };
    }
    formatDate(date) {
        const month = `${date.getMonth() + 1}`.padStart(2, '0');
        const day = `${date.getDate()}`.padStart(2, '0');
        const hour = `${date.getHours()}`.padStart(2, '0');
        const minute = `${date.getMinutes()}`.padStart(2, '0');
        return `${month}-${day} ${hour}:${minute}`;
    }
    buildUserLabel(item) {
        return item.user_profiles?.nickname || item.mobile || item.wx_openid;
    }
    async syncUserMobileIfMissing(userId, mobile) {
        const normalizedUserId = userId?.trim();
        const normalizedMobile = mobile?.trim();
        if (!normalizedUserId || !normalizedMobile) {
            return;
        }
        const user = await this.prisma.users.findUnique({
            where: { id: normalizedUserId },
            select: {
                id: true,
                mobile: true,
            },
        });
        if (!user) {
            throw new common_1.NotFoundException('绑定用户不存在，请先确认该小程序用户已登录');
        }
        if (user.mobile?.trim()) {
            return;
        }
        await this.prisma.users.update({
            where: { id: user.id },
            data: {
                mobile: normalizedMobile,
            },
        });
    }
    async listLoginUsers(keyword) {
        const trimmedKeyword = keyword?.trim() || '';
        const items = await this.prisma.users.findMany({
            where: {
                last_login_at: {
                    not: null,
                },
                ...(trimmedKeyword
                    ? {
                        OR: [
                            { mobile: { contains: trimmedKeyword, mode: 'insensitive' } },
                            { wx_openid: { contains: trimmedKeyword, mode: 'insensitive' } },
                            {
                                user_profiles: {
                                    nickname: { contains: trimmedKeyword, mode: 'insensitive' },
                                },
                            },
                        ],
                    }
                    : {}),
            },
            include: {
                user_profiles: true,
            },
            orderBy: [{ last_login_at: 'desc' }, { created_at: 'desc' }],
            take: 20,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                nickname: item.user_profiles?.nickname || '',
                mobile: item.mobile || '',
                openId: item.wx_openid,
                label: this.buildUserLabel(item),
                lastLoginAtText: item.last_login_at ? this.formatDate(item.last_login_at) : '',
            })),
        };
    }
    async listRiders() {
        const items = await this.prisma.riders.findMany({
            orderBy: { created_at: 'desc' },
            take: 100,
            include: {
                users: {
                    include: {
                        user_profiles: true,
                    },
                },
            },
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                userId: item.user_id || '',
                userLabel: item.users ? this.buildUserLabel(item.users) : '',
                userLastLoginAtText: item.users?.last_login_at ? this.formatDate(item.users.last_login_at) : '',
                name: item.name,
                mobile: item.mobile,
                status: item.status,
                notes: item.notes || '',
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async createRider(dto) {
        if (dto.userId) {
            const user = await this.prisma.users.findUnique({
                where: { id: dto.userId.trim() },
            });
            if (!user) {
                throw new common_1.NotFoundException('绑定用户不存在，请先确认该小程序用户已登录');
            }
        }
        await this.syncUserMobileIfMissing(dto.userId, dto.mobile);
        const item = await this.prisma.riders.create({
            data: {
                user_id: dto.userId?.trim() || null,
                name: dto.name.trim(),
                mobile: dto.mobile.trim(),
                status: dto.status || 'active',
                notes: dto.notes?.trim() || null,
            },
            include: {
                users: {
                    include: {
                        user_profiles: true,
                    },
                },
            },
        });
        return {
            item: {
                id: item.id,
                userId: item.user_id || '',
                userLabel: item.users ? this.buildUserLabel(item.users) : '',
                name: item.name,
                mobile: item.mobile,
                status: item.status,
                notes: item.notes || '',
            },
        };
    }
    async updateRider(id, dto) {
        if (dto.userId) {
            const user = await this.prisma.users.findUnique({
                where: { id: dto.userId.trim() },
            });
            if (!user) {
                throw new common_1.NotFoundException('绑定用户不存在，请先确认该小程序用户已登录');
            }
        }
        await this.syncUserMobileIfMissing(dto.userId, dto.mobile);
        const item = await this.prisma.riders.update({
            where: { id },
            data: {
                user_id: dto.userId === undefined ? undefined : (dto.userId?.trim() || null),
                name: dto.name?.trim() || undefined,
                mobile: dto.mobile?.trim() || undefined,
                status: dto.status,
                notes: dto.notes === undefined ? undefined : (dto.notes?.trim() || null),
            },
            include: {
                users: {
                    include: {
                        user_profiles: true,
                    },
                },
            },
        });
        return {
            item: {
                id: item.id,
                userId: item.user_id || '',
                userLabel: item.users ? this.buildUserLabel(item.users) : '',
                name: item.name,
                mobile: item.mobile,
                status: item.status,
                notes: item.notes || '',
            },
        };
    }
    async assertRiderExists(riderId) {
        if (!riderId) {
            return null;
        }
        const rider = await this.prisma.riders.findFirst({
            where: {
                id: riderId,
                status: 'active',
            },
        });
        if (!rider) {
            throw new common_1.NotFoundException('配送员不存在或未启用');
        }
        return rider;
    }
    async getDashboard() {
        const [storeOrderCount, serviceOrderCount, pendingStoreCount, pendingServiceCount, userCount, latestStoreOrders, latestServiceOrders] = await Promise.all([
            this.prisma.orders.count(),
            this.prisma.service_orders.count(),
            this.prisma.orders.count({
                where: {
                    status: {
                        in: ['pending_payment', 'paid', 'accepted', 'picking', 'processing'],
                    },
                },
            }),
            this.prisma.service_orders.count({
                where: {
                    status: {
                        in: ['pending_payment', 'paid', 'accepted', 'picking', 'processing'],
                    },
                },
            }),
            this.prisma.users.count(),
            this.prisma.orders.findMany({
                orderBy: { created_at: 'desc' },
                take: 5,
                include: {
                    order_items: {
                        orderBy: { created_at: 'asc' },
                        take: 1,
                    },
                },
            }),
            this.prisma.service_orders.findMany({
                orderBy: { created_at: 'desc' },
                take: 5,
            }),
        ]);
        const recentOrders = [
            ...latestStoreOrders.map((item) => ({
                id: item.id,
                orderNo: item.order_no,
                bizType: 'store',
                title: item.order_items[0]?.product_name ? `帮买 · ${item.order_items[0].product_name}` : '帮买订单',
                status: item.status,
                amount: Number(item.payable_amount),
                createdAt: item.created_at,
            })),
            ...latestServiceOrders.map((item) => ({
                id: item.id,
                orderNo: item.order_no,
                bizType: 'service',
                title: `服务 · ${item.service_type_code}`,
                status: item.status,
                amount: Number(item.fee_amount),
                createdAt: item.created_at,
            })),
        ]
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(0, 8)
            .map((item) => ({
            id: item.id,
            orderNo: item.orderNo,
            bizType: item.bizType,
            title: item.title,
            status: item.status,
            amount: item.amount,
            createdAtText: this.formatDate(item.createdAt),
        }));
        return {
            item: {
                stats: [
                    { label: '用户数', value: String(userCount) },
                    { label: '帮买订单', value: String(storeOrderCount) },
                    { label: '服务订单', value: String(serviceOrderCount) },
                    { label: '待处理总数', value: String(pendingStoreCount + pendingServiceCount) },
                ],
                recentOrders,
            },
        };
    }
    async listProducts() {
        await this.ensureDefaultCategory();
        const items = await this.prisma.products.findMany({
            orderBy: [{ created_at: 'desc' }],
            include: {
                product_categories: true,
                product_skus: {
                    where: { status: 'enabled' },
                    orderBy: [{ created_at: 'asc' }],
                },
            },
            take: 50,
        });
        return {
            items: items.map((item) => this.mapProductItem(item)),
        };
    }
    async listProductCategories() {
        await this.ensureDefaultCategory();
        const items = await this.prisma.product_categories.findMany({
            where: { status: 'enabled' },
            orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                name: item.name,
                sortOrder: item.sort_order,
            })),
        };
    }
    async createProduct(dto) {
        this.validateProductPayload(dto);
        await this.assertCategoryExists(dto.categoryId);
        const item = await this.prisma.$transaction(async (tx) => {
            const product = await tx.products.create({
                data: {
                    category_id: dto.categoryId,
                    name: dto.name.trim(),
                    subtitle: dto.subtitle?.trim() || null,
                    description: dto.description?.trim() || null,
                    cover_url: dto.coverUrl?.trim() || null,
                    unit: dto.unit?.trim() || null,
                    sort_order: dto.sortOrder,
                    status: 'on_sale',
                },
            });
            for (const sku of dto.skus) {
                await tx.product_skus.create({
                    data: {
                        product_id: product.id,
                        sku_name: sku.skuName.trim(),
                        price: this.normalizeDecimal(sku.price) ?? 0,
                        original_price: this.normalizeDecimal(sku.originalPrice),
                        stock: sku.stock,
                        status: 'enabled',
                    },
                });
            }
            return tx.products.findUniqueOrThrow({
                where: { id: product.id },
                include: {
                    product_categories: true,
                    product_skus: {
                        orderBy: [{ created_at: 'asc' }],
                    },
                },
            });
        });
        return {
            item: this.mapProductItem(item),
        };
    }
    async updateProduct(id, dto) {
        this.validateProductPayload(dto);
        await this.assertCategoryExists(dto.categoryId);
        const exists = await this.prisma.products.findUnique({
            where: { id },
            include: {
                product_skus: true,
            },
        });
        if (!exists) {
            throw new common_1.NotFoundException('商品不存在');
        }
        const item = await this.prisma.$transaction(async (tx) => {
            await tx.products.update({
                where: { id },
                data: {
                    category_id: dto.categoryId,
                    name: dto.name.trim(),
                    subtitle: dto.subtitle?.trim() || null,
                    description: dto.description?.trim() || null,
                    cover_url: dto.coverUrl?.trim() || null,
                    unit: dto.unit?.trim() || null,
                    sort_order: dto.sortOrder,
                },
            });
            const incomingIds = new Set(dto.skus.map((sku) => sku.id).filter(Boolean));
            const deletableIds = exists.product_skus
                .map((sku) => sku.id)
                .filter((skuId) => !incomingIds.has(skuId));
            if (deletableIds.length) {
                await tx.product_skus.deleteMany({
                    where: {
                        product_id: id,
                        id: { in: deletableIds },
                    },
                });
            }
            for (const sku of dto.skus) {
                if (sku.id) {
                    await tx.product_skus.update({
                        where: { id: sku.id },
                        data: {
                            sku_name: sku.skuName.trim(),
                            price: this.normalizeDecimal(sku.price) ?? 0,
                            original_price: this.normalizeDecimal(sku.originalPrice),
                            stock: sku.stock,
                        },
                    });
                    continue;
                }
                await tx.product_skus.create({
                    data: {
                        product_id: id,
                        sku_name: sku.skuName.trim(),
                        price: this.normalizeDecimal(sku.price) ?? 0,
                        original_price: this.normalizeDecimal(sku.originalPrice),
                        stock: sku.stock,
                        status: 'enabled',
                    },
                });
            }
            return tx.products.findUniqueOrThrow({
                where: { id },
                include: {
                    product_categories: true,
                    product_skus: {
                        orderBy: [{ created_at: 'asc' }],
                    },
                },
            });
        });
        return {
            item: this.mapProductItem(item),
        };
    }
    async updateProductStatus(id, status) {
        const item = await this.prisma.products.update({
            where: { id },
            data: { status },
            include: {
                product_categories: true,
                product_skus: {
                    orderBy: [{ created_at: 'asc' }],
                },
            },
        });
        return {
            item: this.mapProductItem(item),
        };
    }
    async updateSku(id, dto) {
        const exists = await this.prisma.product_skus.findUnique({
            where: { id },
        });
        if (!exists) {
            throw new common_1.NotFoundException('SKU 不存在');
        }
        const item = await this.prisma.$transaction(async (tx) => {
            const updated = await tx.product_skus.update({
                where: { id },
                data: {
                    sku_name: dto.skuName?.trim() || undefined,
                    price: dto.price == null ? undefined : (this.normalizeDecimal(dto.price) ?? 0),
                    original_price: dto.originalPrice === undefined ? undefined : this.normalizeDecimal(dto.originalPrice),
                    stock: dto.stock,
                    status: dto.status?.trim() || undefined,
                },
            });
            if (dto.stock !== undefined && dto.stock !== exists.stock) {
                await this.inventoryService.createLog(tx, {
                    skuId: exists.id,
                    productId: exists.product_id,
                    bizType: 'admin_adjust',
                    bizId: exists.id,
                    changeQty: dto.stock - exists.stock,
                    beforeStock: exists.stock,
                    afterStock: dto.stock,
                    operatorType: 'admin',
                    remark: '后台手动调整库存',
                });
            }
            return updated;
        });
        return {
            item: {
                id: item.id,
                skuName: item.sku_name,
                price: Number(item.price),
                originalPrice: item.original_price == null ? null : Number(item.original_price),
                stock: item.stock,
                status: item.status,
            },
        };
    }
    async listInventoryLogs() {
        const items = await this.prisma.inventory_logs.findMany({
            orderBy: { created_at: 'desc' },
            include: {
                products: true,
                product_skus: true,
            },
            take: 100,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                productId: item.product_id,
                productName: item.products.name,
                skuId: item.sku_id,
                skuName: item.product_skus.sku_name,
                bizType: item.biz_type,
                bizId: item.biz_id || '',
                changeQty: item.change_qty,
                beforeStock: item.before_stock,
                afterStock: item.after_stock,
                operatorType: item.operator_type,
                remark: item.remark || '',
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async completeStoreOrderRefund(id, dto) {
        const shouldRestock = dto.restock !== false;
        const result = await this.prisma.$transaction(async (tx) => {
            const order = await tx.orders.findUnique({
                where: { id },
                include: {
                    order_items: true,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('订单不存在');
            }
            if (order.status === 'refunded') {
                const existingRefund = await tx.refunds.findFirst({
                    where: {
                        biz_type: 'order',
                        biz_order_id: order.id,
                        status: 'completed',
                    },
                    orderBy: { created_at: 'desc' },
                });
                return {
                    order,
                    refund: existingRefund,
                };
            }
            if (order.status !== 'refund_pending') {
                throw new common_1.BadRequestException('当前订单尚未提交退款申请，不能直接完成退款');
            }
            for (const item of order.order_items) {
                if (!item.sku_id || !item.product_id) {
                    throw new common_1.BadRequestException(`订单商品缺少真实商品或 SKU：${item.product_name}`);
                }
                const sku = await tx.product_skus.findUnique({
                    where: { id: item.sku_id },
                });
                if (!sku) {
                    throw new common_1.BadRequestException(`退款失败，SKU 不存在：${item.product_name}`);
                }
                if (shouldRestock) {
                    await tx.product_skus.update({
                        where: { id: sku.id },
                        data: {
                            stock: {
                                increment: item.quantity,
                            },
                        },
                    });
                }
                await this.inventoryService.createLog(tx, {
                    skuId: sku.id,
                    productId: item.product_id,
                    bizType: 'refund_restore',
                    bizId: order.id,
                    changeQty: shouldRestock ? item.quantity : 0,
                    beforeStock: sku.stock,
                    afterStock: shouldRestock ? sku.stock + item.quantity : sku.stock,
                    operatorType: 'admin',
                    remark: dto.reason?.trim() ||
                        (shouldRestock
                            ? `订单退款回补库存：${item.product_name}`
                            : `订单退款完成，不回补库存：${item.product_name}`),
                });
            }
            const now = new Date();
            await tx.orders.update({
                where: { id: order.id },
                data: {
                    status: 'refunded',
                    updated_at: now,
                },
            });
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: order.status,
                    to_status: 'refunded',
                    operator_type: 'admin',
                    remark: dto.reason?.trim() ||
                        (shouldRestock ? '后台完成退款并回补库存' : '后台完成退款，不回补库存'),
                },
            });
            const refund = await tx.refunds.create({
                data: {
                    refund_no: this.buildRefundNo(),
                    biz_type: 'order',
                    biz_order_id: order.id,
                    user_id: order.user_id,
                    refund_amount: order.paid_amount || order.payable_amount,
                    reason: dto.reason?.trim() || null,
                    status: 'completed',
                    completed_at: now,
                },
            });
            return {
                order: {
                    ...order,
                    status: 'refunded',
                },
                refund,
                restock: shouldRestock,
            };
        });
        return {
            item: {
                orderId: result.order.id,
                orderNo: result.order.order_no,
                status: result.order.status,
                refundId: result.refund?.id || '',
                refundNo: result.refund?.refund_no || '',
                restock: result.restock,
            },
        };
    }
    async updateStoreOrderStatus(id, nextStatus) {
        const transitionMap = this.getStoreOrderTransitionMap();
        const item = await this.prisma.$transaction(async (tx) => {
            const order = await tx.orders.findUnique({
                where: { id },
            });
            if (!order) {
                throw new common_1.NotFoundException('订单不存在');
            }
            if (order.status === nextStatus) {
                return order;
            }
            this.ensureNextStatusAllowed(order.status, nextStatus, transitionMap);
            const now = new Date();
            const updated = await tx.orders.update({
                where: { id: order.id },
                data: {
                    status: nextStatus,
                    completed_at: nextStatus === 'completed' ? now : order.completed_at,
                    cancelled_at: nextStatus === 'cancelled' ? now : order.cancelled_at,
                    updated_at: now,
                },
            });
            await tx.order_status_logs.create({
                data: {
                    order_id: order.id,
                    from_status: order.status,
                    to_status: nextStatus,
                    operator_type: 'admin',
                    remark: this.buildStoreOrderStatusRemark(nextStatus),
                },
            });
            if (order.assigned_rider_id) {
                await this.createDeliveryLog(tx, {
                    bizType: 'order',
                    bizOrderId: order.id,
                    riderId: order.assigned_rider_id,
                    action: nextStatus === 'accepted'
                        ? 'accepted'
                        : nextStatus === 'delivering'
                            ? 'delivering'
                            : nextStatus === 'delivered'
                                ? 'delivered'
                                : nextStatus === 'completed'
                                    ? 'completed'
                                    : 'cancelled',
                    remark: this.buildStoreOrderStatusRemark(nextStatus),
                });
            }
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
    async assignStoreOrderRider(id, riderId) {
        const rider = await this.assertRiderExists(riderId?.trim());
        const item = await this.prisma.$transaction(async (tx) => {
            const updated = await tx.orders.update({
                where: { id },
                data: {
                    assigned_rider_id: rider?.id || null,
                    assigned_at: rider ? new Date() : null,
                },
            });
            if (rider) {
                await this.createDeliveryLog(tx, {
                    bizType: 'order',
                    bizOrderId: updated.id,
                    riderId: rider.id,
                    action: 'assigned',
                    remark: `后台派单给配送员：${rider.name}`,
                });
            }
            return updated;
        });
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                assignedRiderId: item.assigned_rider_id || '',
            },
        };
    }
    async uploadImage(file, dto, req) {
        if (!file.mimetype.startsWith('image/')) {
            throw new common_1.BadRequestException('仅支持图片文件上传');
        }
        const uploaded = await this.storageService.uploadImage({
            originalName: file.originalname,
            mimeType: file.mimetype,
            folder: dto.folder || 'products',
            buffer: file.buffer,
        });
        const protocol = req.headers['x-forwarded-proto']?.toString() || req.protocol;
        const host = req.get('host') || '';
        const baseUrl = (0, url_helper_1.resolvePublicBaseUrl)({
            configured: process.env.PUBLIC_BASE_URL,
            protocol,
            host,
        });
        return {
            item: {
                provider: uploaded.provider,
                key: uploaded.key,
                url: (0, url_helper_1.buildPublicUrl)(baseUrl, uploaded.url),
                relativeUrl: uploaded.url,
            },
        };
    }
    async listStoreOrders() {
        const items = await this.prisma.orders.findMany({
            orderBy: { created_at: 'desc' },
            include: {
                riders: true,
                users: {
                    include: {
                        user_profiles: true,
                    },
                },
                order_items: {
                    orderBy: { created_at: 'asc' },
                    take: 1,
                },
            },
            take: 50,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                orderNo: item.order_no,
                userLabel: item.users.user_profiles?.nickname || item.users.wx_openid || item.users.id,
                title: item.order_items[0]?.product_name ? `帮买 · ${item.order_items[0].product_name}` : '帮买订单',
                status: item.status,
                canCompleteRefund: item.status === 'refund_pending',
                assignedRiderId: item.assigned_rider_id || '',
                assignedRiderName: item.riders?.name || '',
                amount: Number(item.payable_amount),
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async listServiceOrders() {
        const items = await this.prisma.service_orders.findMany({
            orderBy: { created_at: 'desc' },
            include: {
                riders: true,
                users: {
                    include: {
                        user_profiles: true,
                    },
                },
            },
            take: 50,
        });
        return {
            items: items.map((item) => ({
                id: item.id,
                orderNo: item.order_no,
                userLabel: item.users.user_profiles?.nickname || item.users.wx_openid || item.users.id,
                title: `服务 · ${item.service_type_code}`,
                status: item.status,
                assignedRiderId: item.assigned_rider_id || '',
                assignedRiderName: item.riders?.name || '',
                amount: Number(item.fee_amount),
                contactPhone: item.contact_phone,
                createdAtText: this.formatDate(item.created_at),
            })),
        };
    }
    async updateServiceOrderStatus(id, nextStatus) {
        const transitionMap = this.getServiceOrderTransitionMap();
        const item = await this.prisma.$transaction(async (tx) => {
            const order = await tx.service_orders.findUnique({
                where: { id },
            });
            if (!order) {
                throw new common_1.NotFoundException('服务订单不存在');
            }
            if (order.status === nextStatus) {
                return order;
            }
            this.ensureNextStatusAllowed(order.status, nextStatus, transitionMap);
            const now = new Date();
            const updated = await tx.service_orders.update({
                where: { id: order.id },
                data: {
                    status: nextStatus,
                    accepted_at: nextStatus === 'accepted' ? now : order.accepted_at,
                    started_at: nextStatus === 'processing' ? now : order.started_at,
                    completed_at: nextStatus === 'completed' ? now : order.completed_at,
                    cancelled_at: nextStatus === 'cancelled' ? now : order.cancelled_at,
                    updated_at: now,
                },
            });
            await tx.service_order_status_logs.create({
                data: {
                    service_order_id: order.id,
                    from_status: order.status,
                    to_status: nextStatus,
                    operator_type: 'admin',
                    remark: this.buildServiceOrderStatusRemark(nextStatus),
                },
            });
            if (order.assigned_rider_id) {
                await this.createDeliveryLog(tx, {
                    bizType: 'service_order',
                    bizOrderId: order.id,
                    riderId: order.assigned_rider_id,
                    action: nextStatus === 'accepted'
                        ? 'accepted'
                        : nextStatus === 'processing'
                            ? 'started_service'
                            : nextStatus === 'completed'
                                ? 'completed'
                                : 'cancelled',
                    remark: this.buildServiceOrderStatusRemark(nextStatus),
                });
            }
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
    async assignServiceOrderRider(id, riderId) {
        const rider = await this.assertRiderExists(riderId?.trim());
        const item = await this.prisma.$transaction(async (tx) => {
            const updated = await tx.service_orders.update({
                where: { id },
                data: {
                    assigned_rider_id: rider?.id || null,
                    assigned_at: rider ? new Date() : null,
                },
            });
            if (rider) {
                await this.createDeliveryLog(tx, {
                    bizType: 'service_order',
                    bizOrderId: updated.id,
                    riderId: rider.id,
                    action: 'assigned',
                    remark: `后台派单给配送员：${rider.name}`,
                });
            }
            return updated;
        });
        return {
            item: {
                id: item.id,
                orderNo: item.order_no,
                assignedRiderId: item.assigned_rider_id || '',
            },
        };
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        storage_service_1.StorageService,
        inventory_service_1.InventoryService])
], AdminService);
//# sourceMappingURL=admin.service.js.map