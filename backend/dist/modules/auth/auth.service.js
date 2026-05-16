"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../database/prisma.service");
const auth_token_service_1 = require("./auth-token.service");
let AuthService = class AuthService {
    constructor(prisma, configService, authTokenService) {
        this.prisma = prisma;
        this.configService = configService;
        this.authTokenService = authTokenService;
    }
    getWechatConfig() {
        const appId = (this.configService.get('WECHAT_APP_ID') || '').trim();
        const appSecret = (this.configService.get('WECHAT_APP_SECRET') || '').trim();
        if (!appId || !appSecret || appId === 'your_wechat_appid' || appSecret === 'your_wechat_app_secret') {
            throw new common_1.ServiceUnavailableException('WECHAT_APP_ID / WECHAT_APP_SECRET 未配置');
        }
        return { appId, appSecret };
    }
    async exchangeCodeForSession(code) {
        const { appId, appSecret } = this.getWechatConfig();
        const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
        url.searchParams.set('appid', appId);
        url.searchParams.set('secret', appSecret);
        url.searchParams.set('js_code', code);
        url.searchParams.set('grant_type', 'authorization_code');
        let response;
        try {
            response = await fetch(url);
        }
        catch (error) {
            throw new common_1.BadGatewayException(`调用微信登录接口失败: ${error instanceof Error ? error.message : 'network error'}`);
        }
        let data;
        try {
            data = (await response.json());
        }
        catch (_) {
            throw new common_1.BadGatewayException('微信登录接口返回了不可解析的响应');
        }
        if (!response.ok) {
            throw new common_1.BadGatewayException(`微信登录接口异常: HTTP ${response.status}`);
        }
        if (!data.openid || !data.session_key) {
            const msg = data.errmsg || '未获取到 openid / session_key';
            throw new common_1.UnauthorizedException(`微信登录失败: ${msg}`);
        }
        return data;
    }
    async loginWithWechat(dto) {
        const normalizedCode = dto.code.trim();
        const session = await this.exchangeCodeForSession(normalizedCode);
        const openId = session.openid;
        const nickname = `微信用户${openId.slice(-4).padStart(4, '0')}`;
        const user = await this.prisma.users.upsert({
            where: { wx_openid: openId },
            update: {
                wx_unionid: session.unionid || undefined,
                last_login_at: new Date(),
            },
            create: {
                wx_openid: openId,
                wx_unionid: session.unionid || null,
                source: 'wechat_miniprogram',
                status: 'active',
                last_login_at: new Date(),
            },
            select: {
                id: true,
                wx_openid: true,
                created_at: true,
                last_login_at: true,
            },
        });
        await this.prisma.user_profiles.upsert({
            where: { user_id: user.id },
            update: {
                nickname,
            },
            create: {
                user_id: user.id,
                nickname,
                gender: 0,
            },
        });
        const profile = await this.prisma.users.findUnique({
            where: { id: user.id },
            include: {
                user_profiles: true,
            },
        });
        return {
            item: {
                userId: profile?.id || user.id,
                openId: profile?.wx_openid || user.wx_openid,
                nickname: profile?.user_profiles?.nickname || nickname,
                avatarUrl: profile?.user_profiles?.avatar_url || '',
                loginAt: profile?.last_login_at || user.last_login_at,
                createdAt: profile?.created_at || user.created_at,
            },
            token: this.authTokenService.sign(user.id),
            mode: 'wechat_code2session',
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService,
        auth_token_service_1.AuthTokenService])
], AuthService);
//# sourceMappingURL=auth.service.js.map