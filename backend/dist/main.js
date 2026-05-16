"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const express = require("express");
const path_1 = require("path");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const port = Number(process.env.PORT || 3000);
    const projectRoot = (0, path_1.resolve)(process.cwd(), '..');
    const adminRoot = (0, path_1.resolve)(projectRoot, 'admin');
    const uploadRoot = (0, path_1.resolve)(process.cwd(), 'uploads');
    console.log('[bootstrap] starting app', {
        cwd: process.cwd(),
        projectRoot,
        adminRoot,
        uploadRoot,
        port,
        nodeEnv: process.env.NODE_ENV,
    });
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.enableCors({
        origin: true,
        credentials: false,
    });
    app.use('/admin', express.static(adminRoot));
    app.use('/uploads', express.static(uploadRoot));
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
    }));
    console.log('[bootstrap] app initialized, about to listen', { port });
    await app.listen(port, '0.0.0.0');
    console.log('[bootstrap] listening success', {
        port,
        url: await app.getUrl(),
    });
}
process.on('unhandledRejection', (error) => {
    console.error('[bootstrap] unhandledRejection', error);
});
process.on('uncaughtException', (error) => {
    console.error('[bootstrap] uncaughtException', error);
});
bootstrap().catch((error) => {
    console.error('[bootstrap] startup failed', error);
    process.exit(1);
});
//# sourceMappingURL=main.js.map