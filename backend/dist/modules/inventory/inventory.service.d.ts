import { Prisma } from '@prisma/client';
type CreateInventoryLogInput = {
    skuId: string;
    productId: string;
    bizType: 'payment_deduct' | 'refund_restore' | 'admin_adjust' | 'admin_create';
    bizId?: string | null;
    changeQty: number;
    beforeStock: number;
    afterStock: number;
    operatorType: 'system' | 'admin' | 'user';
    operatorId?: string | null;
    remark?: string | null;
};
export declare class InventoryService {
    private isUuid;
    createLog(tx: Prisma.TransactionClient, input: CreateInventoryLogInput): Promise<void>;
}
export {};
