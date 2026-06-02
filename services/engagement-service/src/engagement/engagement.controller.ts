import { Controller, Get } from '@nestjs/common';
import { EngagementService } from './engagement.service';

@Controller('engagement')
export class EngagementController {
  constructor(private engagementService: EngagementService) {}

  @Get('messages')
  getMessages() {
    return this.engagementService.getMessages();
  }
}
