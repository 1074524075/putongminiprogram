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
exports.StorageService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const promises_1 = require("fs/promises");
const path_1 = require("path");
const crypto_1 = require("crypto");
let StorageService = class StorageService {
    constructor(configService) {
        this.configService = configService;
    }
    sanitizeFolder(folder) {
        const raw = (folder || 'products').trim().toLowerCase();
        return raw.replace(/[^a-z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '') || 'products';
    }
    guessExt(originalName, mimeType) {
        const ext = (0, path_1.extname)(originalName || '').toLowerCase();
        if (ext) {
            return ext;
        }
        if (mimeType === 'image/png') {
            return '.png';
        }
        if (mimeType === 'image/webp') {
            return '.webp';
        }
        if (mimeType === 'image/gif') {
            return '.gif';
        }
        return '.jpg';
    }
    async uploadImage(params) {
        const provider = (this.configService.get('STORAGE_PROVIDER') || 'local').trim().toLowerCase();
        if (provider !== 'local') {
            throw new Error(`当前仅实现本地存储，未接入 provider=${provider}`);
        }
        const folder = this.sanitizeFolder(params.folder);
        const ext = this.guessExt(params.originalName, params.mimeType);
        const now = new Date();
        const year = `${now.getFullYear()}`;
        const month = `${now.getMonth() + 1}`.padStart(2, '0');
        const day = `${now.getDate()}`.padStart(2, '0');
        const objectKey = `${folder}/${year}/${month}/${day}/${(0, crypto_1.randomUUID)()}${ext}`;
        const relativePath = (0, path_1.resolve)('uploads', objectKey);
        const targetPath = (0, path_1.resolve)(process.cwd(), relativePath);
        await (0, promises_1.mkdir)((0, path_1.resolve)(targetPath, '..'), { recursive: true });
        await (0, promises_1.writeFile)(targetPath, params.buffer);
        return {
            provider,
            key: objectKey,
            url: `/uploads/${objectKey}`,
        };
    }
};
exports.StorageService = StorageService;
exports.StorageService = StorageService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], StorageService);
//# sourceMappingURL=storage.service.js.map