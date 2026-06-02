import { Controller, Get } from '@nestjs/common';

/**
 * Health Check Controller
 * 
 * Used by load balancers and monitoring tools to check service health.
 */
@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      service: 'contact-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      port: process.env.SERVICE_PORT || 3009,
    };
  }
}
