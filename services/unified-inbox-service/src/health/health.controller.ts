import { Controller, Get } from '@nestjs/common';

declare const process: {
  env: Record<string, string | undefined>;
};

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      service: 'unified-inbox-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      port: process.env.SERVICE_PORT || 3010,
    };
  }
}
