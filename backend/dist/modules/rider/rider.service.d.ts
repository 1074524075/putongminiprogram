import { PrismaService } from '../database/prisma.service';
export declare class RiderService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private formatDate;
    private mapServiceTitle;
    private createDeliveryLog;
    private getActiveRiderByUserId;
    getProfile(userId: string): Promise<{
        item: {
            id: string;
            userId: string;
            name: string;
            mobile: string;
            status: string;
            vehicleType: string;
            notes: string;
        };
    }>;
    listStoreOrders(userId: string): Promise<{
        items: {
            id: string;
            bizType: string;
            orderNo: string;
            status: string;
            title: string;
            contactName: string;
            contactPhone: string;
            addressText: string;
            createdAt: Date;
            createdAtText: string;
        }[];
    }>;
    getStoreOrder(id: string, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
            contactName: string;
            contactPhone: string;
            addressText: string;
            remark: string;
            createdAtText: string;
            items: {
                id: string;
                productName: string;
                skuName: string;
                quantity: number;
            }[];
        };
    }>;
    listServiceOrders(userId: string): Promise<{
        items: {
            id: string;
            bizType: string;
            orderNo: string;
            status: string;
            title: string;
            contactPhone: string;
            addressText: string;
            createdAt: Date;
            createdAtText: string;
        }[];
    }>;
    getServiceOrder(id: string, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
            title: string;
            contactPhone: string;
            addressText: string;
            remark: string;
            createdAtText: string;
        };
    }>;
    updateStoreOrderStatus(id: string, userId: string, nextStatus: 'accepted' | 'delivering' | 'delivered'): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
    updateServiceOrderStatus(id: string, userId: string, nextStatus: 'accepted' | 'processing' | 'completed'): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
}
