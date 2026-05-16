import { ConfigService } from '@nestjs/config';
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
        coverUrl?: string;
        tags: GoodsTag[];
        skuId?: string;
    }>;
};
export declare class StoreService {
    private readonly prisma;
    private readonly configService;
    constructor(prisma: PrismaService, configService: ConfigService);
    private normalizeCoverUrl;
    private ensureTestCatalog;
    getCatalog(): Promise<{
        items: CatalogSection[];
        source: string;
    }>;
}
export {};
