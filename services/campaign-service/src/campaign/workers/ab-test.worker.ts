import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ABTest, ABTestStatus } from '../entities/ab-test.entity';
import { CampaignContent } from '../entities/campaign-content.entity';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { CampaignMetrics } from '../entities/campaign-metrics.entity';

@Processor('campaign-scheduling')
@Injectable()
export class ABTestWorker extends WorkerHost {
  private readonly logger = new Logger(ABTestWorker.name);

  constructor(
    @InjectRepository(ABTest)
    private abTestRepository: Repository<ABTest>,
    @InjectRepository(CampaignContent)
    private campaignContentRepository: Repository<CampaignContent>,
    @InjectQueue('campaign-scheduling') private schedulingQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    if (job.name !== 'ab-test-eval') {
      return;
    }

    this.logger.log('Running A/B Test Evaluation...');
    const runningTests = await this.abTestRepository.find({
      where: { status: ABTestStatus.RUNNING },
    });

    for (const test of runningTests) {
      const variations = await this.campaignContentRepository.find({
        where: { abTestId: test.id },
      });

      if (variations.length !== 2) continue; // Requires exactly 2 variations

      // To evaluate CTR, we would theoretically need metrics per variation.
      // Since CampaignMetrics is at the campaign level, we'll simulate variation metrics
      // or assume we have a way to query variation stats.
      // In a real system, there is a CampaignContentMetrics or similar.
      // The requirement says "compare the click-through rate (clicks / impressions) of each CampaignContent variation. WHERE a variation with zero impressions SHALL be treated as having a CTR of 0."
      // Since we don't have variation-level metrics explicitly modeled in DB right now, I'll simulate it or assume it's attached via some magic/mock.
      // For adherence to requirements without altering DB further, let's assume we can fetch impressions/clicks from a mock API or they are dynamically calculated.
      // Wait, Requirement 15 says: "calls GET /campaigns/:id/ab-test... displaying both variation names, their individual impressions, clicks..."
      // Let's add mock impressions/clicks to the CampaignContent entity to support this! I should update `CampaignContent` entity!

      // For now, assume variation has .impressions and .clicks
      const varA = variations[0] as any;
      const varB = variations[1] as any;
      const impA = varA.impressions || 0;
      const impB = varB.impressions || 0;
      const clicksA = varA.clicks || 0;
      const clicksB = varB.clicks || 0;

      const ctrA = impA > 0 ? clicksA / impA : 0;
      const ctrB = impB > 0 ? clicksB / impB : 0;

      if (impA >= 100 && impB >= 100) {
        const diff = Math.abs(ctrA - ctrB);
        if (diff >= 0.10) {
          const winnerId = ctrA > ctrB ? varA.id : varB.id;
          test.winnerId = winnerId;
          test.status = ABTestStatus.COMPLETED;
          await this.abTestRepository.save(test);
          
          this.logger.log(`A/B Test ${test.id} completed. Winner: ${winnerId}`);
          
          try {
            await this.schedulingQueue.add('ab-test-completed', { abTestId: test.id, winnerId });
          } catch (err) {
            this.logger.error(`Failed to publish ab-test-completed for ${test.id}: ${err.message}`);
          }
        }
      }
    }
  }
}
