import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AuthTokenService } from './auth-token.service';
import { WechatLoginDto } from './dto/wechat-login.dto';
export declare class AuthService {
    private readonly prisma;
    private readonly configService;
    private readonly authTokenService;
    constructor(prisma: PrismaService, configService: ConfigService, authTokenService: AuthTokenService);
    private getWechatConfig;
    private exchangeCodeForSession;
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
