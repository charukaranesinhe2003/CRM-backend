import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthController } from './health/health.controller';
import { UnifiedInboxController } from './inbox/unified-inbox.controller';
import { UnifiedInboxService } from './inbox/unified-inbox.service';
import { PrismaModule } from './prisma/prisma.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { SocialAuthModule } from './social-auth/social-auth.module';
import { InboxModule } from './inbox/inbox.module';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, SocialAuthModule, WebhooksModule, InboxModule],
  controllers: [HealthController, UnifiedInboxController],
  providers: [UnifiedInboxService],
})
export class AppModule {}
