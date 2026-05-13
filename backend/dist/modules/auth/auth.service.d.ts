import { PrismaService } from '../database/prisma.service';
import { WechatLoginDto } from './dto/wechat-login.dto';
export declare class AuthService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    loginWithWechat(dto: WechatLoginDto): Promise<{
        item: {
            userId: string;
            openId: string;
            nickname: string;
            avatarUrl: string;
            loginAt: Date | null;
            createdAt: Date;
        };
        token: string;
        mode: string;
    }>;
}
