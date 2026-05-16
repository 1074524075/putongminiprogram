declare class CreateStoreOrderItemDto {
    productId: string;
    skuId?: string;
    productName?: string;
    skuName?: string;
    unitPrice?: string;
    quantity: number;
}
export declare class CreateStoreOrderDto {
    addressId: string;
    remark?: string;
    submitAsPaid?: boolean;
    items: CreateStoreOrderItemDto[];
}
export {};
