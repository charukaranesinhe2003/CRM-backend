import { Body, Controller, Get, Post, Query, Req, BadRequestException } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { Request } from 'express';

@Controller('webhooks/facebook')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Get()
  verify(@Query('hub.mode') mode: string, @Query('hub.challenge') challenge: string, @Query('hub.verify_token') token: string) {
    const expected = process.env.META_VERIFY_TOKEN || 'verify_token_example';
    if (mode === 'subscribe' && token === expected) {
      return +challenge;
    }

    throw new BadRequestException('Verification failed');
  }

  @Post()
  async handleEvent(@Req() req: Request, @Body() body: any) {
    // Delegate to service
    await this.webhooksService.handleWebhook(body);
    return { success: true };
  }
}
