import { WechatLoginDto } from './dto/wechat-login.dto';
import { AuthService } from './auth.service';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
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
