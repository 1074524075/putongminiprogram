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
const FALLBACK_CATALOG = [
    {
        id: 'fresh',
        name: '生鲜果蔬',
        hint: '每日常买',
        desc: '适合放水果、叶菜、菌菇、肉蛋等高频生鲜。',
        anchor: 'section-fresh',
        goods: [
            { id: 'fallback-1', name: '本地小番茄', spec: '500g / 盒', desc: '适合作为首页推荐爆款位', price: '¥8.9', badge: '生鲜', cover: 'linear-gradient(135deg, #dce9d7 0%, #f3f1e8 100%)', tags: ['hot', 'regular'] },
            { id: 'fallback-2', name: '鲜牛奶', spec: '950ml / 瓶', desc: '可替换为巴氏奶、酸奶等冷藏商品', price: '¥14.5', badge: '乳品', cover: 'linear-gradient(135deg, #efe6d8 0%, #f8f5ef 100%)', tags: ['regular'] },
            { id: 'fallback-3', name: '土鸡蛋', spec: '10枚 / 盒', desc: '适合做早餐刚需商品模板', price: '¥16.8', badge: '禽蛋', cover: 'linear-gradient(135deg, #f2ebd7 0%, #faf6ef 100%)', tags: ['hot'] },
            { id: 'fallback-4', name: '西兰花', spec: '1颗 / 约350g', desc: '蔬菜类模板，可继续扩充叶菜根茎类', price: '¥6.8', badge: '蔬菜', cover: 'linear-gradient(135deg, #dae8d6 0%, #f6f4ec 100%)', tags: ['promo'] },
        ],
    },
    {
        id: 'drinks',
        name: '零食饮料',
        hint: '下午茶',
        desc: '适合做饮品、气泡水、坚果零食、方便速食专区。',
        anchor: 'section-drinks',
        goods: [
            { id: 'fallback-8', name: '气泡水', spec: '6瓶 / 组', desc: '适合平台活动组合商品模板', price: '¥22', badge: '饮品', cover: 'linear-gradient(135deg, #dde7eb 0%, #f4f8f9 100%)', tags: ['promo'] },
            { id: 'fallback-9', name: '混合坚果', spec: '400g / 袋', desc: '办公室和家庭常备零食模板', price: '¥28', badge: '零食', cover: 'linear-gradient(135deg, #e9dfd2 0%, #f7f2ea 100%)', tags: ['hot'] },
            { id: 'fallback-10', name: '吐司面包', spec: '500g / 袋', desc: '可替换早餐烘焙类商品', price: '¥11.9', badge: '烘焙', cover: 'linear-gradient(135deg, #efe6d9 0%, #fbf6ef 100%)', tags: ['regular'] },
        ],
    },
    {
        id: 'daily',
        name: '日用百货',
        hint: '家庭刚需',
        desc: '适合纸品、清洁、洗护、厨房用品等高频日用。',
        anchor: 'section-daily',
        goods: [
            { id: 'fallback-12', name: '抽纸', spec: '3层 8包', desc: '家庭纸品标准模板', price: '¥19.9', badge: '纸品', cover: 'linear-gradient(135deg, #ece9e2 0%, #faf8f3 100%)', tags: ['hot'] },
            { id: 'fallback-13', name: '洗衣液', spec: '2kg / 瓶', desc: '清洁洗护常见大件商品', price: '¥32', badge: '清洁', cover: 'linear-gradient(135deg, #dfe8e4 0%, #f5f8f6 100%)', tags: ['promo'] },
            { id: 'fallback-14', name: '厨房垃圾袋', spec: '45只 / 卷', desc: '适合补充低客单价家庭用品', price: '¥8.5', badge: '家务', cover: 'linear-gradient(135deg, #e4e2da 0%, #f7f5ef 100%)', tags: ['regular'] },
        ],
    },
];
let StoreService = class StoreService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getCatalog() {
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
            items: sections.length ? sections : FALLBACK_CATALOG,
            source: sections.length ? 'database' : 'fallback',
        };
    }
};
exports.StoreService = StoreService;
exports.StoreService = StoreService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], StoreService);
//# sourceMappingURL=store.service.js.map