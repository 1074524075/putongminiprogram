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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
const DEV_USER_OPENID = 'dev_putong_user';
let UsersService = class UsersService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async resolveUserId(userId) {
        if (userId?.trim()) {
            return userId.trim();
        }
        const user = await this.prisma.users.upsert({
            where: { wx_openid: DEV_USER_OPENID },
            update: {
                last_login_at: new Date(),
            },
            create: {
                wx_openid: DEV_USER_OPENID,
                source: 'wechat_miniprogram',
                status: 'active',
                last_login_at: new Date(),
            },
            select: {
                id: true,
            },
        });
        await this.prisma.user_profiles.upsert({
            where: { user_id: user.id },
            update: {},
            create: {
                user_id: user.id,
                nickname: '邻里用户',
                gender: 0,
            },
        });
        return user.id;
    }
    async getUserBase(userId) {
        const resolvedUserId = await this.resolveUserId(userId);
        const user = await this.prisma.users.findUnique({
            where: { id: resolvedUserId },
            include: {
                user_profiles: true,
            },
        });
        if (!user) {
            throw new common_1.NotFoundException('用户不存在');
        }
        return user;
    }
    async getMe(userId) {
        const user = await this.getUserBase(userId);
        return {
            item: {
                id: user.id,
                openId: user.wx_openid,
                nickname: user.user_profiles?.nickname || '邻里用户',
                avatarUrl: user.user_profiles?.avatar_url || '',
                mobile: user.mobile || '',
                status: user.status,
                createdAt: user.created_at,
                lastLoginAt: user.last_login_at,
            },
        };
    }
    async getProfileSummary(userId) {
        const user = await this.getUserBase(userId);
        const [storeOrders, serviceOrders, historyItems] = await Promise.all([
            this.prisma.orders.findMany({
                where: { user_id: user.id },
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
                where: { user_id: user.id },
                orderBy: { created_at: 'desc' },
                take: 5,
            }),
            this.prisma.order_items.findMany({
                where: {
                    orders: {
                        user_id: user.id,
                    },
                },
                orderBy: { created_at: 'desc' },
                take: 50,
            }),
        ]);
        const allStatuses = [...storeOrders.map((item) => item.status), ...serviceOrders.map((item) => item.status)];
        const pendingStatuses = new Set(['pending_payment', 'paid', 'accepted', 'picking', 'pending_accept', 'processing']);
        const deliveringStatuses = new Set(['delivering']);
        const reviewStatuses = new Set(['completed']);
        const aftersaleStatuses = new Set(['refund_pending', 'refunded']);
        const pendingCount = allStatuses.filter((status) => pendingStatuses.has(status)).length;
        const deliveringCount = allStatuses.filter((status) => deliveringStatuses.has(status)).length;
        const reviewCount = allStatuses.filter((status) => reviewStatuses.has(status)).length;
        const aftersaleCount = allStatuses.filter((status) => aftersaleStatuses.has(status)).length;
        const recentOrders = [
            ...storeOrders.map((order) => ({
                id: order.id,
                title: `帮买 · ${order.order_items[0]?.product_name || '商品采购'}`,
                status: order.status,
                meta: `${this.formatDate(order.created_at)} 下单`,
                createdAt: order.created_at.getTime(),
            })),
            ...serviceOrders.map((order) => ({
                id: order.id,
                title: `服务 · ${this.mapServiceTypeName(order.service_type_code)}`,
                status: order.status,
                meta: `${this.formatDate(order.created_at)} 下单`,
                createdAt: order.created_at.getTime(),
            })),
        ]
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 5)
            .map(({ createdAt: _createdAt, ...item }) => item);
        const historyMap = new Map();
        for (const item of historyItems) {
            const key = item.product_name.trim();
            if (!key) {
                continue;
            }
            const found = historyMap.get(key);
            if (found) {
                found.count += 1;
                continue;
            }
            historyMap.set(key, {
                id: item.id,
                name: key,
                count: 1,
            });
        }
        const historyGoods = Array.from(historyMap.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 6)
            .map((item) => ({
            id: item.id,
            name: item.name,
            extra: `已购买 ${item.count} 次`,
        }));
        return {
            item: {
                user: {
                    id: user.id,
                    nickname: user.user_profiles?.nickname || '邻里用户',
                    avatarUrl: user.user_profiles?.avatar_url || '',
                    loginHint: user.last_login_at ? '登录状态已同步后端' : '尚未完成登录',
                },
                stats: [
                    { label: '待处理', value: String(pendingCount) },
                    { label: '配送中', value: String(deliveringCount) },
                    { label: '待评价', value: String(reviewCount) },
                    { label: '售后中', value: String(aftersaleCount) },
                ],
                recentOrders,
                historyGoods,
            },
        };
    }
    async findOne(id) {
        return this.getMe(id);
    }
    formatDate(date) {
        const month = `${date.getMonth() + 1}`.padStart(2, '0');
        const day = `${date.getDate()}`.padStart(2, '0');
        const hour = `${date.getHours()}`.padStart(2, '0');
        const minute = `${date.getMinutes()}`.padStart(2, '0');
        return `${month}-${day} ${hour}:${minute}`;
    }
    mapServiceTypeName(code) {
        if (code === 'express') {
            return '帮取快递';
        }
        if (code === 'food') {
            return '帮取外卖';
        }
        if (code === 'trash') {
            return '帮扔垃圾';
        }
        return '服务订单';
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], UsersService);
//# sourceMappingURL=users.service.js.map