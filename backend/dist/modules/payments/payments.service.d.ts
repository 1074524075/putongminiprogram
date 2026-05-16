import { PrismaService } from '../database/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
export declare class PaymentsService {
    private readonly prisma;
    private readonly inventoryService;
    constructor(prisma: PrismaService, inventoryService: InventoryService);
    private toDbBizType;
    private isStoreBizType;
    private isUuid;
    private buildPayNo;
    private resolveBizOrder;
    createPayment(bizType: 'store_order' | 'service_order', bizOrderId: string, userId: string): Promise<{
        item: {
            id: string;
            payNo: string;
            bizType: "store_order" | "service_order";
            bizOrderId: string;
            amount: number;
            status: string;
            payChannel: string;
            mockPaySupported: boolean;
        };
    }>;
    confirmMockPayment(paymentId: string, userId: string, thirdPartyTradeNo?: string): Promise<{
        item: {
            id: string;
            payNo: string;
            bizType: string;
            bizOrderId: string;
            amount: number;
            status: string;
            thirdPartyTradeNo: string;
            paidAt: Date | null;
        };
    }>;
}
