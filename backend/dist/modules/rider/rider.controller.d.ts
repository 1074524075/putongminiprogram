import { UpdateRiderServiceOrderStatusDto } from './dto/update-rider-service-order-status.dto';
import { UpdateRiderStoreOrderStatusDto } from './dto/update-rider-store-order-status.dto';
import { RiderService } from './rider.service';
export declare class RiderController {
    private readonly riderService;
    constructor(riderService: RiderService);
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
    updateStoreOrderStatus(id: string, dto: UpdateRiderStoreOrderStatusDto, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
    updateServiceOrderStatus(id: string, dto: UpdateRiderServiceOrderStatusDto, userId: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
}
