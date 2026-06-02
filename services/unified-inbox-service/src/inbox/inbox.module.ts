import { Module } from '@nestjs/common';
import { UnifiedInboxService } from './unified-inbox.service';
import { InboxGateway } from './inbox.gateway';
import { PrismaModule } from '../prisma/prisma.module';
import { NlpService } from './nlp.service';
import { TemplatesService } from './templates.service';
import { TemplatesController } from './templates.controller';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { AiReplyService } from './ai-reply.service';

@Module({
  imports: [PrismaModule],
  controllers: [TemplatesController, ReviewsController],
  providers: [UnifiedInboxService, InboxGateway, NlpService, TemplatesService, ReviewsService, AiReplyService],
  exports: [UnifiedInboxService, InboxGateway, NlpService, AiReplyService],
})
export class InboxModule {}
