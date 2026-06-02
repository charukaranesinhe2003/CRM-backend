import { Controller, Get } from '@nestjs/common';
import { CampaignService } from './campaign.service';

@Controller('campaigns')
export class CampaignController {
  constructor(private campaignService: CampaignService) {}

  @Get()
  getCampaigns() {
    return this.campaignService.getCampaigns();
  }
}
