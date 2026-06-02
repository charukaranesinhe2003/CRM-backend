import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { CampaignController } from './campaign.controller';
import { CampaignService } from './campaign.service';
import { Campaign } from './entities/campaign.entity';
import { CampaignTargeting } from './entities/campaign-targeting.entity';
import { CampaignContent } from './entities/campaign-content.entity';
import { CampaignMetrics } from './entities/campaign-metrics.entity';
import { ABTest } from './entities/ab-test.entity';
import { HttpModule } from '@nestjs/axios';
import { LifecycleWorker } from './workers/lifecycle.worker';
import { AdSpendWorker } from './workers/ad-spend.worker';
import { ABTestWorker } from './workers/ab-test.worker';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Campaign,
      CampaignTargeting,
      CampaignContent,
      CampaignMetrics,
      ABTest,
    ]),
    HttpModule,
    BullModule.registerQueue({
      name: 'campaign-scheduling',
    }),
  ],
  controllers: [CampaignController],
  providers: [
    CampaignService,
    LifecycleWorker,
    AdSpendWorker,
    ABTestWorker,
  ],
  exports: [CampaignService],
})
export class CampaignModule {}
