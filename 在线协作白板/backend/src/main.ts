import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);
    const configService = app.get(ConfigService);
    
    const port = configService.get<number>('PORT', 3001);
    const corsOrigin = configService.get<string>('CORS_ORIGIN', '*');
    
    app.enableCors({
      origin: corsOrigin,
      credentials: true,
    });
    
    await app.listen(port);
    console.log(`🚀 Whiteboard Backend is running on http://localhost:${port}`);
  } catch (error) {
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
