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
exports.AddressesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
const DEV_USER_OPENID = 'dev_putong_user';
let AddressesService = class AddressesService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getCurrentUserId() {
        const user = await this.prisma.users.upsert({
            where: { wx_openid: DEV_USER_OPENID },
            update: {
                last_login_at: new Date(),
            },
            create: {
                wx_openid: DEV_USER_OPENID,
                source: 'wechat_miniprogram',
                status: 'active',
                last_login_at: new Date(),
            },
            select: {
                id: true,
            },
        });
        return user.id;
    }
    formatAddress(address) {
        return {
            id: address.id,
            contactName: address.contact_name,
            phone: address.mobile,
            region: address.region_text || '',
            detail: address.address_detail,
            tag: address.tag,
            isDefault: address.is_default,
            latitude: address.latitude,
            longitude: address.longitude,
            createdAt: address.created_at,
            updatedAt: address.updated_at,
        };
    }
    async list() {
        const userId = await this.getCurrentUserId();
        const items = await this.prisma.user_addresses.findMany({
            where: {
                user_id: userId,
                status: 'active',
            },
            orderBy: [
                { is_default: 'desc' },
                { updated_at: 'desc' },
            ],
        });
        return {
            items: items.map((item) => this.formatAddress(item)),
        };
    }
    async findOne(id) {
        const userId = await this.getCurrentUserId();
        const item = await this.prisma.user_addresses.findFirst({
            where: {
                id,
                user_id: userId,
                status: 'active',
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('地址不存在');
        }
        return {
            item: this.formatAddress(item),
        };
    }
    async create(dto) {
        const userId = await this.getCurrentUserId();
        if (dto.isDefault) {
            await this.prisma.user_addresses.updateMany({
                where: { user_id: userId },
                data: { is_default: false },
            });
        }
        const created = await this.prisma.user_addresses.create({
            data: {
                user_id: userId,
                contact_name: dto.contactName.trim(),
                mobile: dto.mobile.trim(),
                region_text: (dto.regionText || '').trim(),
                address_detail: dto.addressDetail.trim(),
                tag: (dto.tag || '家').trim() || '家',
                is_default: Boolean(dto.isDefault),
                status: 'active',
            },
        });
        return {
            item: this.formatAddress(created),
        };
    }
    async update(id, dto) {
        const userId = await this.getCurrentUserId();
        const existing = await this.prisma.user_addresses.findFirst({
            where: {
                id,
                user_id: userId,
                status: 'active',
            },
        });
        if (!existing) {
            throw new common_1.NotFoundException('地址不存在');
        }
        if (dto.isDefault) {
            await this.prisma.user_addresses.updateMany({
                where: { user_id: userId },
                data: { is_default: false },
            });
        }
        const updated = await this.prisma.user_addresses.update({
            where: { id },
            data: {
                contact_name: dto.contactName?.trim(),
                mobile: dto.mobile?.trim(),
                region_text: dto.regionText?.trim(),
                address_detail: dto.addressDetail?.trim(),
                tag: dto.tag?.trim(),
                is_default: dto.isDefault,
            },
        });
        return {
            item: this.formatAddress(updated),
        };
    }
    async setDefault(id) {
        const userId = await this.getCurrentUserId();
        const existing = await this.prisma.user_addresses.findFirst({
            where: {
                id,
                user_id: userId,
                status: 'active',
            },
        });
        if (!existing) {
            throw new common_1.NotFoundException('地址不存在');
        }
        await this.prisma.$transaction([
            this.prisma.user_addresses.updateMany({
                where: { user_id: userId },
                data: { is_default: false },
            }),
            this.prisma.user_addresses.update({
                where: { id },
                data: { is_default: true },
            }),
        ]);
        return {
            success: true,
            id,
        };
    }
    async remove(id) {
        const userId = await this.getCurrentUserId();
        const existing = await this.prisma.user_addresses.findFirst({
            where: {
                id,
                user_id: userId,
                status: 'active',
            },
        });
        if (!existing) {
            throw new common_1.NotFoundException('地址不存在');
        }
        await this.prisma.user_addresses.update({
            where: { id },
            data: {
                status: 'deleted',
                is_default: false,
            },
        });
        return {
            success: true,
            id,
        };
    }
};
exports.AddressesService = AddressesService;
exports.AddressesService = AddressesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AddressesService);
//# sourceMappingURL=addresses.service.js.map