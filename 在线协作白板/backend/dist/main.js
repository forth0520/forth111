"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const config_1 = require("@nestjs/config");
async function bootstrap() {
    try {
        const app = await core_1.NestFactory.create(app_module_1.AppModule);
        const configService = app.get(config_1.ConfigService);
        const port = configService.get('PORT', 3001);
        const corsOrigin = configService.get('CORS_ORIGIN', '*');
        app.enableCors({
            origin: corsOrigin,
            credentials: true,
        });
        await app.listen(port);
        console.log(`🚀 Whiteboard Backend is running on http://localhost:${port}`);
    }
    catch (error) {
        console.error('❌ Failed to start backend:', error);
        process.exit(1);
    }
}
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});
bootstrap();
//# sourceMappingURL=main.js.map