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
exports.AuthTokenService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
let AuthTokenService = class AuthTokenService {
    constructor(configService) {
        this.configService = configService;
    }
    getSecret() {
        const secret = (this.configService.get('JWT_SECRET') || '').trim();
        if (!secret || secret === 'replace_with_a_real_secret') {
            throw new common_1.ServiceUnavailableException('JWT_SECRET 未配置');
        }
        return secret;
    }
    sign(userId) {
        const payload = {
            userId,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
        };
        const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
        const sign = (0, crypto_1.createHmac)('sha256', this.getSecret()).update(encoded).digest('base64url');
        return `${encoded}.${sign}`;
    }
    verify(token) {
        const parts = token.split('.');
        if (parts.length !== 2) {
            throw new common_1.UnauthorizedException('登录态无效');
        }
        const [encoded, signature] = parts;
        const expected = (0, crypto_1.createHmac)('sha256', this.getSecret()).update(encoded).digest('base64url');
        if (!(0, crypto_1.timingSafeEqual)(Buffer.from(signature), Buffer.from(expected))) {
            throw new common_1.UnauthorizedException('登录态校验失败');
        }
        let payload;
        try {
            payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
        }
        catch (_) {
            throw new common_1.UnauthorizedException('登录态解析失败');
        }
        if (!payload.userId || !payload.exp) {
            throw new common_1.UnauthorizedException('登录态缺少必要字段');
        }
        if (payload.exp <= Math.floor(Date.now() / 1000)) {
            throw new common_1.UnauthorizedException('登录态已过期');
        }
        return payload;
    }
};
exports.AuthTokenService = AuthTokenService;
exports.AuthTokenService = AuthTokenService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], AuthTokenService);
//# sourceMappingURL=auth-token.service.js.map