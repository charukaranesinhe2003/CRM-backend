import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Preserve raw body for Stripe webhook signature verification
    rawBody: true,
  });

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3100',
    credentials: true,
  });

  const port = process.env.SERVICE_PORT || 3009;
  await app.listen(port);
  console.log(`Billing Service running on port ${port}`);
}

bootstrap();
