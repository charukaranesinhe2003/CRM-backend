import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Campaign, CampaignStatus } from '../entities/campaign.entity';

@Processor('campaign-scheduling')
@Injectable()
export class AdSpendWorker extends WorkerHost {
  private readonly logger = new Logger(AdSpendWorker.name);

  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    private readonly httpService: HttpService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    if (job.name !== 'ad-spend-sync') {
      return;
    }

    this.logger.log('Running Ad Spend Synchronization...');
    const activeCampaigns = await this.campaignRepository.find({
      where: { status: CampaignStatus.ACTIVE },
      relations: ['targeting']
    });

    for (const campaign of activeCampaigns) {
      if (!campaign.utmCampaign) continue;

      let totalSpend = 0;
      let hasSuccessfulFetch = false;

      // Meta Ads
      try {
        const metaUrl = process.env.META_ADS_API_URL || 'https://mock-meta-ads-api.local';
        const res = await firstValueFrom(
          this.httpService.get(`${metaUrl}/spend?campaign=${campaign.utmCampaign}`, { timeout: 10000 })
        );
        totalSpend += ((res as any).data?.spend || 0);
        hasSuccessfulFetch = true;
      } catch (err) {
        this.logger.error(`Meta Ads API failed for ${campaign.utmCampaign}: ${err.message}`);
      }

      // LinkedIn Ads (only if targeting has LinkedIn)
      if (campaign.targeting && campaign.targeting.platforms?.includes('LinkedIn')) {
        try {
          const linkedInUrl = process.env.LINKEDIN_ADS_API_URL || 'https://mock-linkedin-ads-api.local';
          const res = await firstValueFrom(
            this.httpService.get(`${linkedInUrl}/spend?campaign=${campaign.utmCampaign}`, { timeout: 10000 })
          );
          totalSpend += ((res as any).data?.spend || 0);
          hasSuccessfulFetch = true;
        } catch (err) {
          this.logger.error(`LinkedIn Ads API failed for ${campaign.utmCampaign}: ${err.message}`);
        }
      }

      if (hasSuccessfulFetch) {
        campaign.spent = totalSpend;
        await this.campaignRepository.save(campaign);
        this.logger.log(`Updated spend for campaign ${campaign.id} to ${totalSpend}`);
      }
    }
  }
}
