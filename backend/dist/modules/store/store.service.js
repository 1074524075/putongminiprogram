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
exports.StoreService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let StoreService = class StoreService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async ensureTestCatalog() {
        const category = await this.prisma.product_categories.upsert({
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
        const product = await this.prisma.products.upsert({
            where: {
                id: '22222222-2222-4222-8222-222222222222',
            },
            update: {
                category_id: category.id,
                name: '测试商品',
                subtitle: '当前帮买页使用的真实测试商品',
                description: '用于联调下单链路，确保 order_items.product_id 不为 null。',
                unit: '件',
                status: 'on_sale',
                sort_order: 1,
            },
            create: {
                id: '22222222-2222-4222-8222-222222222222',
                category_id: category.id,
                name: '测试商品',
                subtitle: '当前帮买页使用的真实测试商品',
                description: '用于联调下单链路，确保 order_items.product_id 不为 null。',
                unit: '件',
                status: 'on_sale',
                sort_order: 1,
            },
        });
        await this.prisma.product_skus.upsert({
            where: {
                id: '33333333-3333-4333-8333-333333333333',
            },
            update: {
                product_id: product.id,
                sku_name: '默认规格',
                price: 8.9,
                original_price: 9.9,
                stock: 9999,
                status: 'enabled',
            },
            create: {
                id: '33333333-3333-4333-8333-333333333333',
                product_id: product.id,
                sku_name: '默认规格',
                price: 8.9,
                original_price: 9.9,
                stock: 9999,
                status: 'enabled',
            },
        });
    }
    async getCatalog() {
        await this.ensureTestCatalog();
        const categories = await this.prisma.product_categories.findMany({
            where: {
                status: 'enabled',
            },
            orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
            include: {
                products: {
                    where: {
                        status: 'on_sale',
                    },
                    orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
                    include: {
                        product_skus: {
                            where: {
                                status: 'enabled',
                            },
                            orderBy: [{ created_at: 'asc' }],
                            take: 1,
                        },
                    },
                },
            },
        });
        const sections = categories
            .map((category) => ({
            id: category.id,
            name: category.name,
            hint: '真实商品',
            desc: `当前分类已接入数据库商品，可继续在后台扩充 ${category.name} 商品。`,
            anchor: `section-${category.id}`,
            goods: category.products
                .map((product) => {
                const sku = product.product_skus[0];
                if (!sku) {
                    return null;
                }
                return {
                    id: product.id,
                    skuId: sku.id,
                    name: product.name,
                    spec: sku.sku_name || product.unit || '默认规格',
                    desc: product.subtitle || product.description || '已接入数据库商品',
                    price: `¥${Number(sku.price).toFixed(2).replace(/\.00$/, '')}`,
                    badge: product.unit || category.name,
                    cover: product.cover_url || 'linear-gradient(135deg, #e7ebdf 0%, #f6f4ec 100%)',
                    tags: ['regular'],
                };
            })
                .filter(Boolean),
        }))
            .filter((section) => section.goods.length > 0);
        return {
            items: sections,
            source: 'database',
        };
    }
};
exports.StoreService = StoreService;
exports.StoreService = StoreService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], StoreService);
//# sourceMappingURL=store.service.js.map