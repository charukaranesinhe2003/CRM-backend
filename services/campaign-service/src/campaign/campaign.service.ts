import { Injectable } from '@nestjs/common';

@Injectable()
export class CampaignService {
  getCampaigns() {
    return { message: 'Campaign Service is running' };
  }
}
