import { Controller, Get } from '@nestjs/common';
import { AutomationService } from './automation.service';

@Controller('automation')
export class AutomationController {
  constructor(private automationService: AutomationService) {}

  @Get('workflows')
  getWorkflows() {
    return this.automationService.getWorkflows();
  }
}
