"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
let PrismaService = class PrismaService extends client_1.PrismaClient {
    async onModuleInit() {
        const databaseUrl = process.env.DATABASE_URL;
        if (!databaseUrl) {
            console.error('[prisma] DATABASE_URL is missing');
            throw new Error('DATABASE_URL is missing');
        }
        try {
            const parsed = new URL(databaseUrl);
            console.log('[prisma] connecting', {
                host: parsed.hostname,
                port: parsed.port || '5432',
                database: parsed.pathname.replace(/^\//, ''),
                username: decodeURIComponent(parsed.username),
            });
        }
        catch (error) {
            console.error('[prisma] DATABASE_URL parse failed', {
                message: error instanceof Error ? error.message : String(error),
            });
        }
        try {
            await this.$connect();
            console.log('[prisma] connected');
        }
        catch (error) {
            console.error('[prisma] connect failed', {
                message: error instanceof Error ? error.message : String(error),
            });
            throw error;
        }
    }
    async enableShutdownHooks(app) {
        ;
        this.$on('beforeExit', async () => {
            await app.close();
        });
    }
};
exports.PrismaService = PrismaService;
exports.PrismaService = PrismaService = __decorate([
    (0, common_1.Injectable)()
], PrismaService);
//# sourceMappingURL=prisma.service.js.map