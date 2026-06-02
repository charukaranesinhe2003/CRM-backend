import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { InboxGateway } from './inbox.gateway';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: InboxGateway,
  ) {}

  /**
   * Cron job that runs every 15 minutes to poll Google My Business and Facebook for new reviews.
   */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async pollForReviews() {
    this.logger.log('Polling for new reviews from external platforms...');
    
    // In a real application, you would:
    // 1. Fetch active social accounts for Google/Facebook
    // 2. Hit their respective Graph APIs for new reviews since the last poll
    // 3. Save them to the database
    
    // Mock polling logic for demonstration
    const activeAccounts = await this.prisma.socialAccount.findMany({
      where: { isActive: true },
    });

    for (const account of activeAccounts) {
      // Simulate finding 1 new review occasionally
      if (Math.random() > 0.8) {
        const review = await this.prisma.review.create({
          data: {
            socialAccountId: account.id,
            platformId: `mock_review_${Date.now()}`,
            authorName: 'Jane Doe',
            rating: Math.floor(Math.random() * 5) + 1, // 1 to 5 stars
            content: 'This is a mocked review content polled from the API.',
          },
        });

        this.logger.log(`Polled new review: ${review.id} for account ${account.id}`);
        // Optionally emit to frontend to update the Reviews Dashboard in real-time
        this.gateway.server.emit('review.new', review);
      }
    }
  }

  async findAll() {
    return this.prisma.review.findMany({
      orderBy: { postedAt: 'desc' },
      include: { socialAccount: true },
    });
  }

  async replyToReview(id: string, replyText: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: { socialAccount: true },
    });

    if (!review) {
      throw new Error('Review not found');
    }

    // In a real application, you would send this replyText to the Google/Facebook API here using review.platformId

    const updatedReview = await this.prisma.review.update({
      where: { id },
      data: {
        reply: replyText,
        isReplied: true,
      },
    });

    this.logger.log(`Replied to review ${id}`);
    return updatedReview;
  }
}
