import { PrismaService } from '../database/prisma.service';
type GoodsTag = 'new' | 'hot' | 'promo' | 'regular';
type CatalogSection = {
    id: string;
    name: string;
    hint: string;
    desc: string;
    anchor: string;
    goods: Array<{
        id: string;
        name: string;
        spec: string;
        desc: string;
        price: string;
        badge: string;
        cover: string;
        tags: GoodsTag[];
        skuId?: string;
    }>;
};
export declare class StoreService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private ensureTestCatalog;
    getCatalog(): Promise<{
        items: CatalogSection[];
        source: string;
    }>;
}
export {};
