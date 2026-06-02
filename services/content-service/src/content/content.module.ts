import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { MediaService } from './media.service';
import { PostEntity } from './entities/post.entity';
import { MediaAsset } from './entities/media.entity';
import { EngagementMetric } from './entities/engagement_metric.entity';
import { OptimalTimeCache } from './entities/optimal_time_cache.entity';
import { SchedulingOptimizerService } from './scheduling-optimizer.service';
import { EngagementCollectorService } from './engagement-collector.service';
import { PublishingProcessor } from './publishing.processor';
import { NotificationGateway } from './notification.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PostEntity,
      MediaAsset,
      EngagementMetric,
      OptimalTimeCache,
    ]),
  ],
  controllers: [ContentController],
  providers: [
    ContentService,
    MediaService,
    SchedulingOptimizerService,
    EngagementCollectorService,
    PublishingProcessor,
    NotificationGateway,
  ],
})
export class ContentModule {}

