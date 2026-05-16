import { StoreService } from './store.service';
export declare class StoreController {
    private readonly storeService;
    constructor(storeService: StoreService);
    getCatalog(): Promise<{
        items: {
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
                tags: ("new" | "hot" | "promo" | "regular")[];
                skuId?: string;
            }>;
        }[];
        source: string;
    }>;
}
