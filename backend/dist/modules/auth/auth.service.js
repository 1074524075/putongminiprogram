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
const prisma_service_1 = require("../database/prisma.service");
let AuthService = class AuthService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async loginWithWechat(dto) {
        const normalizedCode = dto.code.trim();
        const devOpenId = `dev_wx_${normalizedCode.slice(0, 24)}`;
        const nickname = `用户${normalizedCode.slice(-4).padStart(4, '0')}`;
        const user = await this.prisma.users.upsert({
            where: { wx_openid: devOpenId },
            update: {
                last_login_at: new Date(),
            },
            create: {
                wx_openid: devOpenId,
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
            token: `dev-token:${user.id}`,
            mode: 'mock_wechat_login',
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuthService);
//# sourceMappingURL=auth.service.js.map