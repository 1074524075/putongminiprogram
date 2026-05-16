import { PrismaService } from '../database/prisma.service';
import { CreateServiceOrderDto } from './dto/create-service-order.dto';
export declare class ServiceOrdersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private isUuid;
    private buildOrderNo;
    private mapTitle;
    private formatDate;
    list(userId: string): Promise<{
        items: {
            id: string;
            bizType: string;
            orderNo: string;
            title: string;
            status: string;
            feeAmount: number;
            itemCount: number;
            createdAt: Date;
            createdAtText: string;
        }[];
    }>;
    findOne(id: string, userId: string): Promise<{
        item: {
            id: string;
            bizType: string;
            orderNo: string;
            title: string;
            status: string;
            serviceTypeCode: string;
            community: string;
            building: string;
            pickupPoint: string;
            pickupCode: string;
            dropoffHint: string;
            orderInfo: string;
            trashType: string;
            timeSlot: string;
            contactPhone: string;
            remark: string;
            feeAmount: number;
            createdAt: Date;
            createdAtText: string;
        };
    }>;
    create(dto: CreateServiceOrderDto, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
            feeAmount: number;
        };
    }>;
}
