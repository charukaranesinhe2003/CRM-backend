import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity, PostStatus } from './entities/post.entity';
import axios from 'axios';
import { NotificationGateway } from './notification.gateway';

@Processor('publishing')
export class PublishingProcessor extends WorkerHost {
  private readonly logger = new Logger(PublishingProcessor.name);
  private readonly socialMediaUrl =
    process.env.SOCIAL_MEDIA_SERVICE_URL || 'http://social-media-service:3003';

  constructor(
    @InjectRepository(PostEntity)
    private postRepo: Repository<PostEntity>,
    private readonly notifications: NotificationGateway,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing publishing job ${job.id} for post ${job.data.postId}`);

    const post = await this.postRepo.findOne({ where: { id: job.data.postId } });

    if (!post) {
      this.logger.error(`Post ${job.data.postId} not found`);
      return;
    }

    if (post.status !== PostStatus.SCHEDULED && post.status !== PostStatus.APPROVED) {
      this.logger.warn(`Post ${post.id} is in status ${post.status}, skipping publish.`);
      return;
    }

    try {
      // Forward the payload to the Social Media service to handle actual API communication
      const payload = {
        content: post.content,
        platforms: post.platforms,
        platformOverrides: post.platformOverrides,
        mediaUrls: [], // Extract from post later
      };

      await axios.post(`${this.socialMediaUrl}/social-media/publish`, payload);

      post.status = PostStatus.PUBLISHED;
      post.publishedAt = new Date();
      await this.postRepo.save(post);

      this.logger.log(`Post ${post.id} published successfully`);
      
      // Notify connected clients
      this.notifications.notifyPostPublished(post);

    } catch (error) {
      this.logger.error(`Failed to publish post ${post.id}: ${error.message}`);
      
      post.status = PostStatus.FAILED;
      post.failureReason = error.message || 'Unknown publishing error';
      await this.postRepo.save(post);
      
      this.notifications.notifyPostFailed(post, post.failureReason);
      throw error;
    }
  }
}
