import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = process.env.SERVICE_PORT || 3004;
  await app.listen(port);
  console.log(`Content Service running on port ${port}`);
}

bootstrap();
