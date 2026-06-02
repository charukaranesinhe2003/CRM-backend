import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EngagementMetric } from './entities/engagement_metric.entity';
import { SchedulingOptimizerService } from './scheduling-optimizer.service';
import axios from 'axios';

const WEIGHTS: Record<string, Record<string, number>> = {
  facebook: { like: 1.0, comment: 3.0, share: 5.0, click: 2.0, save: 0 },
  instagram: { like: 1.0, comment: 3.0, share: 0, click: 0, save: 4.0 },
  twitter: { like: 1.0, comment: 2.5, share: 5.0, click: 2.0, save: 3.0 },
  linkedin: { like: 1.0, comment: 4.0, share: 5.0, click: 3.0, save: 2.0 },
};

@Injectable()
export class EngagementCollectorService {
  private readonly logger = new Logger(EngagementCollectorService.name);
  private readonly inboxUrl =
    process.env.UNIFIED_INBOX_SERVICE_URL || 'http://unified-inbox-service:3010';

  constructor(
    @InjectRepository(EngagementMetric)
    private metricsRepo: Repository<EngagementMetric>,
    private optimizer: SchedulingOptimizerService,
  ) {}

  // Run based on dynamic ENV variable or every 6 hours by default
  @Cron(process.env.ENGAGEMENT_CRON_INTERVAL || CronExpression.EVERY_6_HOURS)
  async collectAllEngagementData() {
    this.logger.log('Starting engagement data collection cron...');

    try {
      // 1. Fetch connected accounts from inbox service
      const accounts = await this.getConnectedAccounts();
      this.logger.log(`Found ${accounts.length} connected accounts.`);

      // 2. Process each account
      for (const account of accounts) {
        await this.processAccount(account);
      }

      this.logger.log('Engagement data collection completed.');
    } catch (error) {
      this.logger.error('Failed to run engagement collection:', error.message);
    }
  }

  private async getConnectedAccounts() {
    try {
      const response = await axios.get(`${this.inboxUrl}/social-auth/accounts/internal-tokens`);
      return response.data || [];
    } catch (err) {
      this.logger.warn(`Could not fetch connected accounts: ${err.message}`);
      return [];
    }
  }

  private async processAccount(account: any) {
    try {
      let rawMetrics = [];

      switch (account.platform.toLowerCase()) {
        case 'facebook':
          rawMetrics = await this.fetchFacebookData(account.platformId, account.accessToken);
          break;
        case 'instagram':
          // rawMetrics = await this.fetchInstagramData(account.platformId, account.accessToken);
          break;
        // other platforms...
      }

      for (const raw of rawMetrics) {
        const metric = this.metricsRepo.create({
          socialAccountId: account.id,
          platform: account.platform,
          platformPostId: raw.id,
          publishedAt: new Date(raw.created_time),
          dayOfWeek: new Date(raw.created_time).getDay(),
          hourOfDay: new Date(raw.created_time).getHours(),
          likes: raw.likes,
          comments: raw.comments,
          shares: raw.shares,
          impressions: raw.impressions,
          engagementScore: this.calculateScore(account.platform, raw),
        });

        // Upsert logic (prevent duplicates for same post)
        const existing = await this.metricsRepo.findOne({
          where: { socialAccountId: account.id, platformPostId: raw.id },
        });

        if (existing) {
          await this.metricsRepo.update(existing.id, metric);
        } else {
          await this.metricsRepo.save(metric);
        }
      }

      // Recompute cache for this account
      if (rawMetrics.length > 0) {
        await this.optimizer.getBestTimes(account.id, account.platform, 'UTC', 3);
      }

    } catch (err) {
      this.logger.error(`Error processing account ${account.id}: ${err.message}`);
    }
  }

  private calculateScore(platform: string, raw: any): number {
    const w = WEIGHTS[platform.toLowerCase()] || WEIGHTS.facebook;
    const rawScore =
      w.like * (raw.likes || 0) +
      w.comment * (raw.comments || 0) +
      w.share * (raw.shares || 0);

    const impressions = Math.max(raw.impressions || 1, 1);
    return (rawScore / impressions) * 1000;
  }

  private async fetchFacebookData(pageId: string, accessToken: string) {
    // Note: Mocking the Graph API call for now until the exact tokens are verified
    // A real implementation would loop through pagination here
    this.logger.debug(`Fetching FB data for page ${pageId}`);
    return []; 
  }
}
