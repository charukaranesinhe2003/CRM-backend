import { Controller, Get } from '@nestjs/common';
import { CrmService } from './crm.service';

@Controller('crm')
export class CrmController {
  constructor(private crmService: CrmService) {}

  @Get('leads')
  getLeads() {
    return this.crmService.getLeads();
  }
}
