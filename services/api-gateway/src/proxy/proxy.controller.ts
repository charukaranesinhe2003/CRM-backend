import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class ProxyController {
  @Get()
  health() {
    return { status: 'API Gateway is running' };
  }
}
