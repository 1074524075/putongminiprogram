import { PrismaService } from '../database/prisma.service';
export declare class UsersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private getUserBase;
    getMe(userId: string): Promise<{
        item: {
            id: string;
            openId: string;
            nickname: string;
            avatarUrl: string;
            mobile: string;
            status: string;
            createdAt: Date;
            lastLoginAt: Date | null;
        };
    }>;
    getProfileSummary(userId: string): Promise<{
        item: {
            user: {
                id: string;
                nickname: string;
                avatarUrl: string;
                loginHint: string;
            };
            stats: {
                label: string;
                value: string;
            }[];
            recentOrders: {
                id: string;
                title: string;
                status: string;
                meta: string;
            }[];
            historyGoods: {
                id: string;
                name: string;
                extra: string;
            }[];
        };
    }>;
    getRoles(userId: string): Promise<{
        item: {
            userId: string;
            roles: string[];
            isRider: boolean;
            riderProfile: {
                id: string;
                name: string;
                mobile: string;
                status: string;
                vehicleType: string;
            } | null;
        };
    }>;
    findOne(id: string): Promise<{
        item: {
            id: string;
            openId: string;
            nickname: string;
            avatarUrl: string;
            mobile: string;
            status: string;
            createdAt: Date;
            lastLoginAt: Date | null;
        };
    }>;
    private formatDate;
    private mapServiceTypeName;
    private mapUserOrderStatus;
}
