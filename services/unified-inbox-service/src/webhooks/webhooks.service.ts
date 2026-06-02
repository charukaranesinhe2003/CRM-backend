import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MetaWebhookBody } from '../common/interfaces/meta-webhook.interface';
import { InboxGateway } from '../inbox/inbox.gateway';
import { NlpService } from '../inbox/nlp.service';

import { AiReplyService } from '../inbox/ai-reply.service';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: InboxGateway,
    private readonly nlpService: NlpService,
    private readonly aiReplyService: AiReplyService,
  ) {}

  async handleWebhook(body: MetaWebhookBody) {
    if (!body || body.object !== 'page') {
      this.logger.warn('Invalid webhook object type');
      return;
    }

    for (const entry of body.entry) {
      for (const msg of entry.messaging) {
        try {
          await this.processMessage(entry.id, msg);
        } catch (err) {
          this.logger.error('Failed to process message', err);
          // Log the error to database for debugging
          await this.logWebhookEvent('facebook', 'message', msg, false, (err as Error).message);
        }
      }
    }
  }

  private async processMessage(pageId: string, msg: any) {
    const senderId = msg.sender?.id;
    const recipientId = msg.recipient?.id;
    const messageText = msg.message?.text || '';
    const timestamp = msg.timestamp;

    if (!senderId || !messageText) {
      this.logger.warn('Missing sender ID or message text');
      return;
    }

    this.logger.log(`Processing message from ${senderId} to page ${recipientId}: ${messageText}`);

    // Find the social account for this page
    const socialAccount = await this.prisma.socialAccount.findFirst({
      where: {
        platform: 'facebook',
        platformId: recipientId,
        isActive: true,
      },
    });

    if (!socialAccount) {
      this.logger.warn(`No active social account found for page ${recipientId}`);
      return;
    }

    // Analyze Sentiment
    const sentiment = this.nlpService.analyzeText(messageText);

    // Find or create conversation
    let conversation = await this.prisma.conversation.findFirst({
      where: {
        socialAccountId: socialAccount.id,
        customerId: senderId,
        status: { in: ['open', 'pending'] },
      },
    });

    if (!conversation) {
      // Fetch customer info from Facebook Graph API
      const customerInfo = await this.fetchCustomerInfo(senderId, socialAccount.accessToken);

      conversation = await this.prisma.conversation.create({
        data: {
          socialAccountId: socialAccount.id,
          customerId: senderId,
          customerName: customerInfo.name || `Customer ${senderId}`,
          customerAvatar: customerInfo.profile_pic || null,
          platform: 'facebook',
          status: 'open',
          lastMessageAt: new Date(timestamp),
          unreadCount: 1,
          sentimentScore: sentiment.score,
          sentimentLabel: sentiment.label,
          isEscalated: sentiment.isEscalated,
        },
      });

      this.logger.log(`Created new conversation ${conversation.id}`);
    } else {
      // Update existing conversation
      conversation = await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(timestamp),
          unreadCount: { increment: 1 },
          sentimentScore: sentiment.score,
          sentimentLabel: sentiment.label,
          isEscalated: conversation.isEscalated || sentiment.isEscalated, // keep escalated if already escalated
        },
      });
    }

    // Create the message
    const message = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        platformId: msg.message?.mid || null,
        senderId: senderId,
        senderType: 'customer',
        content: messageText,
        contentType: msg.message?.attachments ? 'attachment' : 'text',
        attachments: msg.message?.attachments || null,
        isRead: false,
        sentimentScore: sentiment.score,
        sentimentLabel: sentiment.label,
        sentAt: new Date(timestamp),
      },
      include: {
        conversation: {
          include: {
            socialAccount: true,
          },
        },
      },
    });

    this.logger.log(`Created message ${message.id} in conversation ${conversation.id}`);

    // Log successful webhook processing
    await this.logWebhookEvent('facebook', 'message', msg, true);

    // Emit real-time event to connected clients
    this.gateway.emitNewMessage({
      id: message.id,
      conversationId: conversation.id,
      customerId: senderId,
      customerName: conversation.customerName,
      customerAvatar: conversation.customerAvatar,
      content: messageText,
      platform: 'facebook',
      pageName: socialAccount.platformName,
      sentAt: message.sentAt.toISOString(),
      isRead: false,
      sentimentLabel: sentiment.label,
      isEscalated: conversation.isEscalated,
    });

    // Check if AI Auto-Reply is enabled and it's not a highly escalated issue
    if (socialAccount.aiAutoReplyEnabled && !conversation.isEscalated) {
      // Run AI generation asynchronously to avoid blocking webhook response
      this.aiReplyService.generateAndSendReply(conversation.id, socialAccount, messageText).catch(err => {
        this.logger.error('Background AI reply generation failed', err);
      });
    }
  }

  private async fetchCustomerInfo(customerId: string, pageAccessToken: string): Promise<any> {
    try {
      const axios = require('axios');
      const response = await axios.get(`https://graph.facebook.com/v18.0/${customerId}`, {
        params: {
          fields: 'name,profile_pic',
          access_token: pageAccessToken,
        },
      });
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch customer info for ${customerId}`, error);
      return { name: null, profile_pic: null };
    }
  }

  private async logWebhookEvent(
    platform: string,
    eventType: string,
    payload: any,
    processed: boolean,
    error?: string,
  ) {
    try {
      await this.prisma.webhookEvent.create({
        data: {
          platform,
          eventType,
          payload,
          processed,
          error,
        },
      });
    } catch (err) {
      this.logger.error('Failed to log webhook event', err);
    }
  }
}
