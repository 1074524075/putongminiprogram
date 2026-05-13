import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
export declare class AddressesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private getCurrentUserId;
    private formatAddress;
    list(): Promise<{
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
    findOne(id: string): Promise<{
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
    create(dto: CreateAddressDto): Promise<{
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
    update(id: string, dto: UpdateAddressDto): Promise<{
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
    setDefault(id: string): Promise<{
        success: boolean;
        id: string;
    }>;
    remove(id: string): Promise<{
        success: boolean;
        id: string;
    }>;
}
