import { ApplyRefundDto } from './dto/apply-refund.dto';
import { OrdersService } from './orders.service';
import { CreateStoreOrderDto } from './dto/create-store-order.dto';
export declare class OrdersController {
    private readonly ordersService;
    constructor(ordersService: OrdersService);
    list(userId: string): Promise<{
        items: {
            bizType: string;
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
    listStoreOrders(userId: string): Promise<{
        items: {
            bizType: string;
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
    findOne(id: string, userId: string): Promise<{
        item: {
            bizType: string;
            address: {
                id: string;
                contactName: string;
                phone: string;
                region: string;
                detail: string;
            } | null;
            canConfirmReceipt: boolean;
            canApplyRefund: boolean;
            refund: {
                id: string;
                refundNo: string;
                status: string;
                reason: string;
                refundAmount: number;
                appliedAt: Date;
                completedAt: Date | null;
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
    applyRefund(id: string, dto: ApplyRefundDto, userId: string): Promise<{
        item: {
            orderId: string;
            orderStatus: string;
            reused: boolean;
            refund: {
                id: string;
                refundNo: string;
                status: string;
                reason: string;
                refundAmount: number;
                appliedAt: Date;
                completedAt: Date | null;
            };
        };
    }>;
    confirmReceipt(id: string, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
    createStoreOrder(dto: CreateStoreOrderDto, userId: string): Promise<{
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
