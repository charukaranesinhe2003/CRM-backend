import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Campaign, CampaignStatus } from '../entities/campaign.entity';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Processor('campaign-scheduling')
@Injectable()
export class LifecycleWorker extends WorkerHost {
  private readonly logger = new Logger(LifecycleWorker.name);

  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectQueue('campaign-scheduling') private schedulingQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    if (job.name !== 'lifecycle-check') {
      return;
    }

    this.logger.log('Running lifecycle check...');
    const now = new Date();

    const campaignsToComplete = await this.campaignRepository.find({
      where: [
        { status: CampaignStatus.ACTIVE, endDate: LessThan(now) },
        { status: CampaignStatus.SCHEDULED, endDate: LessThan(now) },
      ],
    });

    if (campaignsToComplete.length === 0) {
      this.logger.log('No campaigns require lifecycle transition.');
      return;
    }

    for (const campaign of campaignsToComplete) {
      campaign.status = CampaignStatus.COMPLETED;
      await this.campaignRepository.save(campaign);
      this.logger.log(`Transitioned campaign ${campaign.id} to COMPLETED.`);

      try {
        await this.schedulingQueue.add('campaign-completed', { campaignId: campaign.id });
      } catch (err) {
        this.logger.error(`Failed to publish campaign-completed for ${campaign.id}: ${err.message}`);
      }
    }
  }
}
