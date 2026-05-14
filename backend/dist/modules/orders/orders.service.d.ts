import { PrismaService } from '../database/prisma.service';
import { CreateStoreOrderDto } from './dto/create-store-order.dto';
export declare class OrdersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private isUuid;
    private resolveUserId;
    private buildOrderNo;
    private formatOrder;
    list(userId?: string): Promise<{
        items: {
            title: string;
            itemCount: number;
            id: string;
            orderNo: string;
            status: string;
            goodsAmount: number;
            deliveryFee: number;
            payableAmount: number;
            createdAt: Date;
        }[];
    }>;
    findOne(id: string, userId?: string): Promise<{
        item: {
            address: {
                id: string;
                contactName: string;
                phone: string;
                region: string;
                detail: string;
            } | null;
            items: {
                id: string;
                productId: string;
                skuId: string;
                productName: string;
                skuName: string;
                unitPrice: number;
                quantity: number;
                totalAmount: number;
            }[];
            id: string;
            orderNo: string;
            status: string;
            goodsAmount: number;
            deliveryFee: number;
            payableAmount: number;
            createdAt: Date;
        };
    }>;
    createStoreOrder(dto: CreateStoreOrderDto): Promise<{
        item: {
            addressId: string;
            id: string;
            orderNo: string;
            status: string;
            goodsAmount: number;
            deliveryFee: number;
            payableAmount: number;
            createdAt: Date;
        };
    }>;
}
