import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

declare const process: {
  env: Record<string, string | undefined>;
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.SERVICE_PORT || 3010;
  await app.listen(port);

  console.log(`Unified Inbox Service running on port ${port}`);
}

bootstrap();
