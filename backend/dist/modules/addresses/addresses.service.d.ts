import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
export declare class AddressesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private formatAddress;
    list(userId: string): Promise<{
        items: {
            id: string;
            contactName: string;
            phone: string;
            region: string;
            detail: string;
            tag: string;
            isDefault: boolean;
            latitude: unknown;
            longitude: unknown;
            createdAt: Date;
            updatedAt: Date;
        }[];
    }>;
    findOne(id: string, userId: string): Promise<{
        item: {
            id: string;
            contactName: string;
            phone: string;
            region: string;
            detail: string;
            tag: string;
            isDefault: boolean;
            latitude: unknown;
            longitude: unknown;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    create(dto: CreateAddressDto, userId: string): Promise<{
        item: {
            id: string;
            contactName: string;
            phone: string;
            region: string;
            detail: string;
            tag: string;
            isDefault: boolean;
            latitude: unknown;
            longitude: unknown;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    update(id: string, dto: UpdateAddressDto, userId: string): Promise<{
        item: {
            id: string;
            contactName: string;
            phone: string;
            region: string;
            detail: string;
            tag: string;
            isDefault: boolean;
            latitude: unknown;
            longitude: unknown;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    setDefault(id: string, userId: string): Promise<{
        success: boolean;
        id: string;
    }>;
    remove(id: string, userId: string): Promise<{
        success: boolean;
        id: string;
    }>;
}
