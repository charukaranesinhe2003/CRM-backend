import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { json } from 'express';
import * as cookieParserImport from 'cookie-parser';
const cookieParser = (cookieParserImport as any).default || cookieParserImport;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Enable Cookie Parser
  app.use(cookieParser());
  
  // 1. Perimeter Defense: Helmet for HTTP Headers & CSP
  app.use(helmet());

  // 2. Rate Limiting: Prevent brute-force & DDoS
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again after 15 minutes',
    }),
  );

  // 3. Payload Size Limits: Reject large payloads to prevent memory exhaustion
  app.use(json({ limit: '2mb' }));

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3100',
    credentials: true,
  });

  const port = process.env.API_GATEWAY_PORT || 3000;
  await app.listen(port);
  console.log(`API Gateway running on port ${port}`);
}

bootstrap();
