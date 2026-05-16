declare class ProductSkuInputDto {
    id?: string;
    skuName: string;
    price: string;
    originalPrice?: string;
    stock: number;
}
export declare class UpsertProductDto {
    categoryId: string;
    name: string;
    subtitle?: string;
    description?: string;
    coverUrl?: string;
    unit?: string;
    sortOrder: number;
    skus: ProductSkuInputDto[];
}
export {};
