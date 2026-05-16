import type { Request } from 'express';
import { InventoryService } from '../inventory/inventory.service';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CompleteRefundDto } from './dto/complete-refund.dto';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { UpdateSkuDto } from './dto/update-sku.dto';
import { UploadImageDto } from './dto/upload-image.dto';
import { UpsertProductDto } from './dto/upsert-product.dto';
type UploadedImageFile = {
    originalname: string;
    mimetype: string;
    buffer: Buffer;
};
export declare class AdminService {
    private readonly prisma;
    private readonly storageService;
    private readonly inventoryService;
    constructor(prisma: PrismaService, storageService: StorageService, inventoryService: InventoryService);
    private buildRefundNo;
    private getStoreOrderTransitionMap;
    private getServiceOrderTransitionMap;
    private ensureNextStatusAllowed;
    private buildStoreOrderStatusRemark;
    private buildServiceOrderStatusRemark;
    private createDeliveryLog;
    private normalizeDecimal;
    private validateProductPayload;
    private assertCategoryExists;
    private ensureDefaultCategory;
    private mapProductItem;
    private formatDate;
    private buildUserLabel;
    private syncUserMobileIfMissing;
    listLoginUsers(keyword?: string): Promise<{
        items: {
            id: string;
            nickname: string;
            mobile: string;
            openId: string;
            label: string;
            lastLoginAtText: string;
        }[];
    }>;
    listRiders(): Promise<{
        items: {
            id: string;
            userId: string;
            userLabel: string;
            userLastLoginAtText: string;
            name: string;
            mobile: string;
            status: string;
            notes: string;
            createdAtText: string;
        }[];
    }>;
    createRider(dto: CreateRiderDto): Promise<{
        item: {
            id: string;
            userId: string;
            userLabel: string;
            name: string;
            mobile: string;
            status: string;
            notes: string;
        };
    }>;
    updateRider(id: string, dto: UpdateRiderDto): Promise<{
        item: {
            id: string;
            userId: string;
            userLabel: string;
            name: string;
            mobile: string;
            status: string;
            notes: string;
        };
    }>;
    private assertRiderExists;
    getDashboard(): Promise<{
        item: {
            stats: {
                label: string;
                value: string;
            }[];
            recentOrders: {
                id: string;
                orderNo: string;
                bizType: string;
                title: string;
                status: string;
                amount: number;
                createdAtText: string;
            }[];
        };
    }>;
    listProducts(): Promise<{
        items: {
            id: string;
            name: string;
            categoryId: string;
            categoryName: string;
            status: string;
            unit: string;
            subtitle: string;
            description: string;
            coverUrl: string;
            sortOrder: number;
            skuCount: number;
            priceText: string;
            stock: number;
            createdAtText: string;
            skus: {
                id: string;
                skuName: string;
                price: number;
                originalPrice: number | null;
                stock: number;
                status: string;
            }[];
        }[];
    }>;
    listProductCategories(): Promise<{
        items: {
            id: string;
            name: string;
            sortOrder: number;
        }[];
    }>;
    createProduct(dto: UpsertProductDto): Promise<{
        item: {
            id: string;
            name: string;
            categoryId: string;
            categoryName: string;
            status: string;
            unit: string;
            subtitle: string;
            description: string;
            coverUrl: string;
            sortOrder: number;
            skuCount: number;
            priceText: string;
            stock: number;
            createdAtText: string;
            skus: {
                id: string;
                skuName: string;
                price: number;
                originalPrice: number | null;
                stock: number;
                status: string;
            }[];
        };
    }>;
    updateProduct(id: string, dto: UpsertProductDto): Promise<{
        item: {
            id: string;
            name: string;
            categoryId: string;
            categoryName: string;
            status: string;
            unit: string;
            subtitle: string;
            description: string;
            coverUrl: string;
            sortOrder: number;
            skuCount: number;
            priceText: string;
            stock: number;
            createdAtText: string;
            skus: {
                id: string;
                skuName: string;
                price: number;
                originalPrice: number | null;
                stock: number;
                status: string;
            }[];
        };
    }>;
    updateProductStatus(id: string, status: 'draft' | 'on_sale' | 'off_sale'): Promise<{
        item: {
            id: string;
            name: string;
            categoryId: string;
            categoryName: string;
            status: string;
            unit: string;
            subtitle: string;
            description: string;
            coverUrl: string;
            sortOrder: number;
            skuCount: number;
            priceText: string;
            stock: number;
            createdAtText: string;
            skus: {
                id: string;
                skuName: string;
                price: number;
                originalPrice: number | null;
                stock: number;
                status: string;
            }[];
        };
    }>;
    updateSku(id: string, dto: UpdateSkuDto): Promise<{
        item: {
            id: string;
            skuName: string;
            price: number;
            originalPrice: number | null;
            stock: number;
            status: string;
        };
    }>;
    listInventoryLogs(): Promise<{
        items: {
            id: string;
            productId: string;
            productName: string;
            skuId: string;
            skuName: string;
            bizType: string;
            bizId: string;
            changeQty: number;
            beforeStock: number;
            afterStock: number;
            operatorType: string;
            remark: string;
            createdAtText: string;
        }[];
    }>;
    completeStoreOrderRefund(id: string, dto: CompleteRefundDto): Promise<{
        item: {
            orderId: string;
            orderNo: string;
            status: string;
            refundId: string;
            refundNo: string;
            restock: boolean | undefined;
        };
    }>;
    updateStoreOrderStatus(id: string, nextStatus: 'accepted' | 'delivering' | 'delivered' | 'completed' | 'cancelled'): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
    assignStoreOrderRider(id: string, riderId?: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            assignedRiderId: string;
        };
    }>;
    uploadImage(file: UploadedImageFile, dto: UploadImageDto, req: Request): Promise<{
        item: {
            provider: string;
            key: string;
            url: string;
            relativeUrl: string;
        };
    }>;
    listStoreOrders(): Promise<{
        items: {
            id: string;
            orderNo: string;
            userLabel: string;
            title: string;
            status: string;
            canCompleteRefund: boolean;
            assignedRiderId: string;
            assignedRiderName: string;
            amount: number;
            createdAtText: string;
        }[];
    }>;
    listServiceOrders(): Promise<{
        items: {
            id: string;
            orderNo: string;
            userLabel: string;
            title: string;
            status: string;
            assignedRiderId: string;
            assignedRiderName: string;
            amount: number;
            contactPhone: string;
            createdAtText: string;
        }[];
    }>;
    updateServiceOrderStatus(id: string, nextStatus: 'accepted' | 'processing' | 'completed' | 'cancelled'): Promise<{
        item: {
            id: string;
            orderNo: string;
            status: string;
        };
    }>;
    assignServiceOrderRider(id: string, riderId?: string): Promise<{
        item: {
            id: string;
            orderNo: string;
            assignedRiderId: string;
        };
    }>;
}
export {};
